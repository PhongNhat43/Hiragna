#!/usr/bin/env bash
set -euo pipefail

# Template: scripts/setup-worktree.sh (Core v0.1)
# Dựng và kiểm chứng .factory/runtime/ từ .factory/lock.json tại đúng factory_commit đã pin.
# Yêu cầu: bash (3.2+), git, python3 (>= 3.8, chỉ dùng thư viện chuẩn).

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

if ! command -v git >/dev/null 2>&1; then
  printf '[FAIL] git is required but not found in PATH.\n' >&2
  exit 1
fi

if ! command -v python3 >/dev/null 2>&1; then
  printf '[FAIL] python3 (>= 3.8) is required but not found in PATH.\n' >&2
  exit 1
fi

export SF_PROJECT_ROOT="$PROJECT_ROOT"

python3 - "$@" <<'PYEOF'
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import tempfile
from pathlib import Path

MIN_PYTHON = (3, 8)
if sys.version_info < MIN_PYTHON:
    sys.stderr.write(f"[FAIL] Python >= {MIN_PYTHON[0]}.{MIN_PYTHON[1]} is required (found {sys.version.split()[0]}).\n")
    sys.exit(1)

PROJECT_ROOT = Path(os.environ["SF_PROJECT_ROOT"]).resolve()
LOCK_PATH = PROJECT_ROOT / ".factory" / "lock.json"
RUNTIME_DIR = PROJECT_ROOT / ".factory" / "runtime"
MANIFEST_NAME = ".manifest.json"

SAFE_KIT_NAME_RE = re.compile(r"^[a-z0-9][a-z0-9_-]*$")
COMMIT_SHA_RE = re.compile(r"^[0-9a-f]{40}([0-9a-f]{24})?$")
SHA256_HEX_RE = re.compile(r"^[0-9a-f]{64}$")
SECRET_URL_RE = re.compile(r"://[^/@\s]+:[^/@\s]+@")
FORBIDDEN_BASENAMES = {".DS_Store", "Thumbs.db", ".env"}


def fail(msg: str) -> None:
    sys.stderr.write(f"[FAIL] {msg}\n")
    sys.exit(1)


def info(msg: str) -> None:
    sys.stdout.write(f"[OK]   {msg}\n")


def run_git(args: list[str], cwd: Path | None = None) -> bytes:
    proc = subprocess.run(
        ["git"] + args,
        cwd=str(cwd) if cwd else None,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if proc.returncode != 0:
        err = proc.stderr.decode("utf-8", errors="replace").strip()
        fail(f"git {' '.join(args)} failed: {err}")
    return proc.stdout


def is_forbidden_relpath(relpath: str) -> bool:
    parts = relpath.split("/")
    for part in parts:
        if part in ("", ".", ".."):
            return True
    base = parts[-1]
    if base in FORBIDDEN_BASENAMES:
        return True
    if base.startswith(".env.") and base != ".env.example":
        return True
    if base.endswith(".log"):
        return True
    return False


def normalize_for_bundle_hash(raw: bytes) -> bytes:
    # Deterministic binary detection: presence of NUL byte -> binary (preserve raw bytes).
    if b"\x00" in raw:
        return raw
    return raw.replace(b"\r\n", b"\n").replace(b"\r", b"\n")


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def parse_ls_tree_z(raw_out: bytes, prefix: str) -> list[tuple[str, str, str]]:
    """Return list of (mode, obj_sha, relpath) sorted by UTF-8 byte order of relpath."""
    entries: list[tuple[str, str, str]] = []
    if not raw_out:
        return entries
    records = raw_out.split(b"\x00")
    for rec in records:
        if not rec:
            continue
        meta, path_b = rec.split(b"\t", 1)
        meta_str = meta.decode("ascii")
        mode, obj_type, obj_sha = meta_str.split(" ")
        path_str = path_b.decode("utf-8", errors="strict")

        if "\n" in path_str or "\r" in path_str:
            fail(f"Unsupported control character in tracked path: {path_str!r}")
        if mode == "120000" or obj_type == "symlink":
            fail(f"Symlink is not allowed in factory bundle: {path_str}")
        if mode == "160000" or obj_type == "commit":
            fail(f"Submodule is not allowed in factory bundle: {path_str}")
        if obj_type != "blob":
            fail(f"Unexpected git object type {obj_type} for {path_str}")

        if not path_str.startswith(prefix):
            fail(f"Tracked path {path_str!r} outside expected prefix {prefix!r}")
        relpath = path_str[len(prefix):]
        if is_forbidden_relpath(relpath):
            fail(f"Forbidden or unsafe file in factory tree: {path_str}")

        norm_mode = "100755" if mode == "100755" else "100644"
        entries.append((norm_mode, obj_sha, relpath))

    entries.sort(key=lambda item: item[2].encode("utf-8"))
    return entries


def compute_bundle_from_repo(repo_dir: Path, commit: str, tree_prefix: str) -> tuple[str, list[tuple[str, str, bytes]]]:
    """Return (bundle_sha256, [(relpath, norm_mode, raw_bytes), ...]) for tree_prefix at commit."""
    raw_tree = run_git(["ls-tree", "-r", "-z", commit, "--", tree_prefix.rstrip("/")], cwd=repo_dir)
    entries = parse_ls_tree_z(raw_tree, tree_prefix)
    if not entries:
        fail(f"No tracked files found under '{tree_prefix}' at commit {commit}")

    manifest_lines: list[str] = []
    files_data: list[tuple[str, str, bytes]] = []
    for norm_mode, obj_sha, relpath in entries:
        raw_bytes = run_git(["cat-file", "blob", obj_sha], cwd=repo_dir)
        norm_bytes = normalize_for_bundle_hash(raw_bytes)
        file_digest = sha256_hex(norm_bytes)
        manifest_lines.append(f"{norm_mode} {file_digest} {relpath}\n")
        files_data.append((relpath, norm_mode, raw_bytes))

    manifest_bytes = "".join(manifest_lines).encode("utf-8")
    return sha256_hex(manifest_bytes), files_data


def compute_bundle_from_disk(kit_dir: Path) -> str:
    """Recompute bundle_sha256 from files currently in .factory/runtime/kits/<name>/."""
    if not kit_dir.is_dir():
        fail(f"Runtime kit directory missing: {kit_dir}")

    entries: list[tuple[str, str, str]] = []
    for root, dirs, files in os.walk(kit_dir, followlinks=False):
        root_path = Path(root)
        for d in dirs:
            dp = root_path / d
            if dp.is_symlink():
                fail(f"Symlink detected in runtime kit: {dp}")
        for f in files:
            fp = root_path / f
            if fp.is_symlink():
                fail(f"Symlink detected in runtime kit: {fp}")
            relpath = fp.relative_to(kit_dir).as_posix()
            if is_forbidden_relpath(relpath):
                fail(f"Forbidden file in runtime kit: {relpath}")
            st_mode = fp.stat().st_mode
            norm_mode = "100755" if (st_mode & stat.S_IXUSR) else "100644"
            raw_bytes = fp.read_bytes()
            norm_bytes = normalize_for_bundle_hash(raw_bytes)
            entries.append((norm_mode, sha256_hex(norm_bytes), relpath))

    if not entries:
        fail(f"Runtime kit directory is empty: {kit_dir}")

    entries.sort(key=lambda item: item[2].encode("utf-8"))
    manifest_bytes = "".join(f"{m} {d} {p}\n" for m, d, p in entries).encode("utf-8")
    return sha256_hex(manifest_bytes)


def validate_lock() -> dict:
    if not LOCK_PATH.is_file():
        fail(f"Missing lock file: {LOCK_PATH}")
    try:
        lock = json.loads(LOCK_PATH.read_text(encoding="utf-8"))
    except Exception as exc:
        fail(f"Invalid JSON in {LOCK_PATH}: {exc}")

    if not isinstance(lock, dict):
        fail("Lock file root must be a JSON object")

    required_keys = (
        "factory_repo",
        "factory_version",
        "factory_commit",
        "core_bundle_sha256",
        "kits",
        "synced_at",
        "synced_by",
    )
    for k in required_keys:
        if k not in lock:
            fail(f"Missing required field in lock.json: '{k}'")

    repo = lock["factory_repo"]
    if not isinstance(repo, str) or not repo.strip():
        fail("Field 'factory_repo' must be a non-empty string")
    if SECRET_URL_RE.search(repo):
        fail("Field 'factory_repo' must not contain embedded credentials/tokens")

    f_ver = lock["factory_version"]
    if not isinstance(f_ver, str) or not f_ver.strip():
        fail("Field 'factory_version' must be a non-empty string")

    f_commit = lock["factory_commit"]
    if not isinstance(f_commit, str) or not COMMIT_SHA_RE.match(f_commit):
        fail("Field 'factory_commit' must be a full lowercase commit SHA (40 or 64 hex chars)")

    core_sha = lock["core_bundle_sha256"]
    if not isinstance(core_sha, str) or not SHA256_HEX_RE.match(core_sha):
        fail("Field 'core_bundle_sha256' must be a 64-char lowercase hex SHA-256")

    if "adapters_bundle_sha256" in lock and lock["adapters_bundle_sha256"] is not None:
        adapters_sha = lock["adapters_bundle_sha256"]
        if not isinstance(adapters_sha, str) or not SHA256_HEX_RE.match(adapters_sha):
            fail("Field 'adapters_bundle_sha256' must be a 64-char lowercase hex SHA-256")

    for meta_key in ("synced_at", "synced_by"):
        val = lock[meta_key]
        if not isinstance(val, str) or not val.strip():
            fail(f"Field '{meta_key}' must be a non-empty string")

    kits = lock["kits"]
    if not isinstance(kits, list) or len(kits) == 0:
        fail("Field 'kits' must be a non-empty list")

    seen_names: set[str] = set()
    for idx, kit in enumerate(kits):
        if not isinstance(kit, dict):
            fail(f"kits[{idx}] must be an object")
        for k_req in ("name", "version", "bundle_sha256"):
            if k_req not in kit or not isinstance(kit[k_req], str) or not kit[k_req].strip():
                fail(f"kits[{idx}].{k_req} must be a non-empty string")
        name = kit["name"]
        if not SAFE_KIT_NAME_RE.match(name):
            fail(f"Unsafe or invalid kit name '{name}' (must match ^[a-z0-9][a-z0-9_-]*$)")
        if name in seen_names:
            fail(f"Duplicate kit name in lock.json: '{name}'")
        seen_names.add(name)
        if not SHA256_HEX_RE.match(kit["bundle_sha256"]):
            fail(f"kits[{idx}].bundle_sha256 must be a 64-char lowercase hex SHA-256")

    return lock


def verify_existing_runtime(lock: dict | None = None) -> dict | None:
    """Verify .factory/runtime/ integrity against its .manifest.json (and lock if provided)."""
    if not RUNTIME_DIR.exists():
        return None
    if RUNTIME_DIR.is_symlink() or not RUNTIME_DIR.is_dir():
        fail(".factory/runtime must be a real directory, not a symlink or file")

    manifest_path = RUNTIME_DIR / MANIFEST_NAME
    if not manifest_path.is_file() or manifest_path.is_symlink():
        fail(f"Runtime tampering detected: missing {manifest_path}")

    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except Exception as exc:
        fail(f"Runtime tampering detected: invalid {manifest_path}: {exc}")

    expected_files: dict[str, dict] = manifest.get("files", {})
    if not isinstance(expected_files, dict) or not expected_files:
        fail("Runtime tampering detected: empty or invalid runtime manifest")

    if lock is not None:
        if manifest.get("factory_commit") != lock["factory_commit"]:
            fail(
                f"Runtime lock mismatch: runtime has commit {manifest.get('factory_commit')}, "
                f"lock expects {lock['factory_commit']}"
            )
        if manifest.get("factory_version") != lock["factory_version"]:
            fail(
                f"Runtime lock mismatch: runtime has version {manifest.get('factory_version')}, "
                f"lock expects {lock['factory_version']}"
            )

    actual_paths: set[str] = set()
    for root, dirs, files in os.walk(RUNTIME_DIR, followlinks=False):
        rp = Path(root)
        for d in dirs:
            dp = rp / d
            if dp.is_symlink():
                fail(f"Runtime tampering detected: symlink directory {dp}")
        for f in files:
            fp = rp / f
            if fp.is_symlink():
                fail(f"Runtime tampering detected: symlink file {fp}")
            rel = fp.relative_to(RUNTIME_DIR).as_posix()
            if rel == MANIFEST_NAME:
                continue
            actual_paths.add(rel)

    expected_paths = set(expected_files.keys())
    extra_paths = sorted(actual_paths - expected_paths)
    if extra_paths:
        fail(f"Runtime tampering detected: unexpected file(s) in .factory/runtime/: {', '.join(extra_paths)}")

    missing_paths = sorted(expected_paths - actual_paths)
    if missing_paths:
        fail(f"Runtime tampering detected: missing file(s) in .factory/runtime/: {', '.join(missing_paths)}")

    for rel in sorted(expected_paths):
        fp = RUNTIME_DIR / rel
        actual_sha = sha256_hex(fp.read_bytes())
        expected_sha = expected_files[rel].get("raw_sha256")
        if actual_sha != expected_sha:
            fail(f"Runtime tampering detected: file modified: .factory/runtime/{rel}")
        actual_mode = "100755" if (fp.stat().st_mode & stat.S_IXUSR) else "100644"
        expected_mode = expected_files[rel].get("mode")
        if actual_mode != expected_mode:
            fail(
                f"Runtime tampering detected: mode modified on .factory/runtime/{rel} "
                f"(expected {expected_mode}, got {actual_mode})"
            )

    if lock is not None:
        disk_core_bundle = compute_bundle_from_disk(RUNTIME_DIR / "core")
        if disk_core_bundle != lock["core_bundle_sha256"]:
            fail(
                f"Runtime core_bundle_sha256 mismatch: "
                f"expected {lock['core_bundle_sha256']}, got {disk_core_bundle}"
            )
        if lock.get("adapters_bundle_sha256"):
            disk_adapters_bundle = compute_bundle_from_disk(RUNTIME_DIR / "adapters")
            if disk_adapters_bundle != lock["adapters_bundle_sha256"]:
                fail(
                    f"Runtime adapters_bundle_sha256 mismatch: "
                    f"expected {lock['adapters_bundle_sha256']}, got {disk_adapters_bundle}"
                )
        for kit in lock["kits"]:
            kit_dir = RUNTIME_DIR / "kits" / kit["name"]
            disk_bundle = compute_bundle_from_disk(kit_dir)
            if disk_bundle != kit["bundle_sha256"]:
                fail(
                    f"Runtime kit '{kit['name']}' bundle_sha256 mismatch: "
                    f"expected {kit['bundle_sha256']}, got {disk_bundle}"
                )

    return manifest


def fetch_pinned_commit(factory_repo: str, commit: str, tmp_dir: Path) -> Path:
    repo_clone = tmp_dir / "factory"
    repo_source = factory_repo
    local_candidate = Path(factory_repo)
    if not ("://" in factory_repo or factory_repo.startswith("git@")):
        if not local_candidate.is_absolute():
            local_candidate = (PROJECT_ROOT / local_candidate).resolve()
        if not local_candidate.exists():
            fail(f"Local factory_repo not found: {factory_repo}")
        repo_source = str(local_candidate)

    run_git(["clone", "--no-checkout", "--quiet", repo_source, str(repo_clone)])
    # Ensure commit object exists locally; if not, try fetching directly by SHA.
    check_proc = subprocess.run(
        ["git", "-C", str(repo_clone), "cat-file", "-e", f"{commit}^{{commit}}"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if check_proc.returncode != 0:
        fetch_proc = subprocess.run(
            ["git", "-C", str(repo_clone), "fetch", "--quiet", "origin", commit],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        if fetch_proc.returncode != 0:
            fail(f"Commit '{commit}' not found in factory_repo '{factory_repo}'")

    run_git(["-C", str(repo_clone), "checkout", "--detach", "--quiet", commit])
    head_sha = run_git(["-C", str(repo_clone), "rev-parse", "HEAD"]).decode("ascii").strip()
    if head_sha != commit:
        fail(f"Checked out commit '{head_sha}' does not match pinned factory_commit '{commit}'")
    return repo_clone


def stage_and_swap_runtime(
    lock: dict,
    core_bundle_sha: str,
    core_files: list[tuple[str, str, bytes]],
    kit_bundles: dict[str, tuple[str, list[tuple[str, str, bytes]]]],
    adapters_bundle_sha: str | None = None,
    adapters_files: list[tuple[str, str, bytes]] | None = None,
) -> None:
    factory_dir = RUNTIME_DIR.parent
    factory_dir.mkdir(parents=True, exist_ok=True)
    stage_dir = Path(tempfile.mkdtemp(prefix=".runtime.stage.", dir=str(factory_dir)))
    backup_dir: Path | None = None

    try:
        manifest_files: dict[str, dict] = {}

        def write_staged(rel_under_runtime: str, mode_str: str, raw: bytes) -> None:
            dest = stage_dir / rel_under_runtime
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(raw)
            os.chmod(dest, 0o755 if mode_str == "100755" else 0o644)
            manifest_files[rel_under_runtime] = {
                "mode": mode_str,
                "raw_sha256": sha256_hex(raw),
            }

        for rel, mode_str, raw in core_files:
            write_staged(f"core/{rel}", mode_str, raw)

        if adapters_files:
            for rel, mode_str, raw in adapters_files:
                write_staged(f"adapters/{rel}", mode_str, raw)

        kit_hashes: dict[str, str] = {}
        for kit_name, (b_sha, files_data) in kit_bundles.items():
            kit_hashes[kit_name] = b_sha
            for rel, mode_str, raw in files_data:
                write_staged(f"kits/{kit_name}/{rel}", mode_str, raw)

        manifest = {
            "factory_version": lock["factory_version"],
            "factory_commit": lock["factory_commit"],
            "core_bundle_sha256": core_bundle_sha,
            "kits": kit_hashes,
            "files": manifest_files,
        }
        if adapters_bundle_sha:
            manifest["adapters_bundle_sha256"] = adapters_bundle_sha
        (stage_dir / MANIFEST_NAME).write_text(
            json.dumps(manifest, indent=2, sort_keys=True) + "\n",
            encoding="utf-8",
        )

        if RUNTIME_DIR.exists():
            backup_dir = factory_dir / f".runtime.bak.{os.getpid()}"
            if backup_dir.exists():
                shutil.rmtree(backup_dir)
            os.replace(RUNTIME_DIR, backup_dir)

        os.replace(stage_dir, RUNTIME_DIR)
        if backup_dir is not None and backup_dir.exists():
            shutil.rmtree(backup_dir)
    except Exception:
        if backup_dir is not None and backup_dir.exists() and not RUNTIME_DIR.exists():
            os.replace(backup_dir, RUNTIME_DIR)
        if stage_dir.exists():
            shutil.rmtree(stage_dir, ignore_errors=True)
        raise


def cmd_setup() -> None:
    lock = validate_lock()

    # Check existing runtime integrity BEFORE fetching or replacing anything.
    existing_manifest = verify_existing_runtime(lock=None)
    if existing_manifest is not None:
        # Always verify disk core/kit bundles against lock even if manifest was edited.
        same_commit = existing_manifest.get("factory_commit") == lock["factory_commit"]
        same_version = existing_manifest.get("factory_version") == lock["factory_version"]
        same_core = existing_manifest.get("core_bundle_sha256") == lock["core_bundle_sha256"]
        same_adapters = existing_manifest.get("adapters_bundle_sha256") == lock.get("adapters_bundle_sha256")
        expected_kits = {k["name"]: k["bundle_sha256"] for k in lock["kits"]}
        same_kits = existing_manifest.get("kits") == expected_kits
        if same_commit and same_version and same_core and same_adapters and same_kits:
            verify_existing_runtime(lock=lock)
            info(f"Runtime already up to date and verified at {lock['factory_commit']} ({lock['factory_version']}).")
            return
        # If lock changed (upgrade), still verify existing runtime wasn't tampered with against its own manifest
        # and against disk core/kit bundles? Checking its own manifest already ran above.

    with tempfile.TemporaryDirectory(prefix="sf-fetch-") as tmp_str:
        repo_clone = fetch_pinned_commit(lock["factory_repo"], lock["factory_commit"], Path(tmp_str))

        version_file = repo_clone / "VERSION"
        if not version_file.is_file():
            fail(f"Missing VERSION file at commit {lock['factory_commit']}")
        actual_version = version_file.read_text(encoding="utf-8").strip()
        if actual_version != lock["factory_version"]:
            fail(
                f"Factory VERSION mismatch at {lock['factory_commit']}: "
                f"expected '{lock['factory_version']}', got '{actual_version}'"
            )

        core_bundle_sha, core_files = compute_bundle_from_repo(repo_clone, lock["factory_commit"], "core/")
        if core_bundle_sha != lock["core_bundle_sha256"]:
            fail(
                f"core_bundle_sha256 mismatch: "
                f"lock expects {lock['core_bundle_sha256']}, computed {core_bundle_sha}"
            )

        kit_bundles: dict[str, tuple[str, list[tuple[str, str, bytes]]]] = {}
        for kit in lock["kits"]:
            name = kit["name"]
            bundle_sha, files_data = compute_bundle_from_repo(repo_clone, lock["factory_commit"], f"kits/{name}/")
            rel_set = {rel for rel, _, _ in files_data}
            for req in ("README.md", "rules.md", "qa_checklist.md"):
                if req not in rel_set:
                    fail(f"Kit '{name}' missing required file '{req}' at commit {lock['factory_commit']}")
            if bundle_sha != kit["bundle_sha256"]:
                fail(
                    f"bundle_sha256 mismatch for kit '{name}': "
                    f"lock expects {kit['bundle_sha256']}, computed {bundle_sha}"
                )
            kit_bundles[name] = (bundle_sha, files_data)

        adapters_bundle_sha: str | None = None
        adapters_files: list[tuple[str, str, bytes]] | None = None
        if lock.get("adapters_bundle_sha256"):
            adapters_bundle_sha, adapters_files = compute_bundle_from_repo(
                repo_clone, lock["factory_commit"], "adapters/"
            )
            if adapters_bundle_sha != lock["adapters_bundle_sha256"]:
                fail(
                    f"adapters_bundle_sha256 mismatch: "
                    f"lock expects {lock['adapters_bundle_sha256']}, computed {adapters_bundle_sha}"
                )

        stage_and_swap_runtime(lock, core_bundle_sha, core_files, kit_bundles, adapters_bundle_sha, adapters_files)

    verify_existing_runtime(lock=lock)
    info(f"Runtime provisioned and verified at {lock['factory_commit']} ({lock['factory_version']}).")


def cmd_verify() -> None:
    lock = validate_lock()
    if not RUNTIME_DIR.exists():
        fail(f"Missing runtime directory: {RUNTIME_DIR}. Run ./scripts/setup-worktree.sh first.")
    verify_existing_runtime(lock=lock)
    info(f"Runtime verified against lock ({lock['factory_commit']}, {len(lock['kits'])} kit(s)).")


def cmd_hash_kit(repo_arg: str, commit: str, kit_name: str) -> None:
    if not SAFE_KIT_NAME_RE.match(kit_name):
        fail(f"Unsafe kit name: {kit_name}")
    if not COMMIT_SHA_RE.match(commit):
        fail(f"Invalid commit SHA: {commit}")
    with tempfile.TemporaryDirectory(prefix="sf-hash-") as tmp_str:
        repo_clone = fetch_pinned_commit(repo_arg, commit, Path(tmp_str))
        bundle_sha, _ = compute_bundle_from_repo(repo_clone, commit, f"kits/{kit_name}/")
        sys.stdout.write(f"{bundle_sha}\n")


def cmd_hash_core(repo_arg: str, commit: str) -> None:
    if not COMMIT_SHA_RE.match(commit):
        fail(f"Invalid commit SHA: {commit}")
    with tempfile.TemporaryDirectory(prefix="sf-hash-") as tmp_str:
        repo_clone = fetch_pinned_commit(repo_arg, commit, Path(tmp_str))
        bundle_sha, _ = compute_bundle_from_repo(repo_clone, commit, "core/")
        sys.stdout.write(f"{bundle_sha}\n")


def cmd_hash_adapters(repo_arg: str, commit: str) -> None:
    if not COMMIT_SHA_RE.match(commit):
        fail(f"Invalid commit SHA: {commit}")
    with tempfile.TemporaryDirectory(prefix="sf-hash-") as tmp_str:
        repo_clone = fetch_pinned_commit(repo_arg, commit, Path(tmp_str))
        bundle_sha, _ = compute_bundle_from_repo(repo_clone, commit, "adapters/")
        sys.stdout.write(f"{bundle_sha}\n")


def main() -> None:
    args = sys.argv[1:]
    if not args:
        cmd_setup()
    elif args == ["--verify"]:
        cmd_verify()
    elif len(args) == 3 and args[0] == "--hash-core":
        cmd_hash_core(args[1], args[2])
    elif len(args) == 3 and args[0] == "--hash-adapters":
        cmd_hash_adapters(args[1], args[2])
    elif len(args) == 4 and args[0] == "--hash-kit":
        cmd_hash_kit(args[1], args[2], args[3])
    else:
        fail("Usage: setup-worktree.sh [--verify | --hash-core <repo> <commit> | --hash-adapters <repo> <commit> | --hash-kit <repo> <commit> <kit_name>]")


if __name__ == "__main__":
    main()
PYEOF
