#!/usr/bin/env bash
# verify.sh — Kiểm tra lớp Software Factory tối thiểu của Hiragna (H001).
# Không kiểm tra hành vi app, không chạm docs/ai/** legacy.

set -u

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT" || exit 1

ERRORS=0

fail() {
  printf '[FAIL] %s\n' "$1" >&2
  ERRORS=$((ERRORS + 1))
}

pass() {
  printf '[OK]   %s\n' "$1"
}

echo "=== 1. Required factory files exist & non-empty ==="
REQUIRED_FILES="
.factory/lock.json
AGENTS.md
CLAUDE.md
scripts/setup-worktree.sh
scripts/verify.sh
docs/01_context/project_overview.md
docs/01_context/architecture.md
docs/01_context/decisions_log.md
docs/02_specs/vocab_phase1.md
docs/02_specs/srs_engine.md
docs/03_backlog/BACKLOG.md
"
BEFORE_ERRORS=$ERRORS
for rel in $REQUIRED_FILES; do
  if [ ! -f "$rel" ]; then
    fail "Missing required file: $rel"
  elif [ ! -s "$rel" ]; then
    fail "Empty required file: $rel"
  fi
done
for script in scripts/setup-worktree.sh scripts/verify.sh; do
  if [ -f "$script" ] && [ ! -x "$script" ]; then
    fail "Not executable: $script"
  fi
done
if [ "$ERRORS" -eq "$BEFORE_ERRORS" ]; then
  pass "All required factory files exist, are non-empty and scripts are executable."
fi

echo "=== 2. Validate .factory/lock.json ==="
if ! command -v python3 >/dev/null 2>&1; then
  fail "python3 is required to validate .factory/lock.json"
else
  if python3 - <<'PYEOF'
import json
import re
import sys
from pathlib import Path

EXPECTED = {
    "factory_version": "0.3.0-draft",
    "factory_commit": "5f9ed489663fb44aa374e645bdc6ecbaa2b7a12e",
    "core_bundle_sha256": "923c3447c9b09f81dc3b2765503d28e2b7400a9bcc24432d3e3f905e22df0304",
    "adapters_bundle_sha256": "b0e43cd8111def3543483e3b9db2497fd90334fecb137d5f67781325de054ed1",
    "kits": {
        "web-frontend": ("0.1.0-draft", "5f9d63bc1f2ee9fd84ab0ef3ba53a56362c98fc0bb22fdf54d04433d34fb82c6"),
        "japanese-learning": ("0.1.0-draft", "0aecf3e0978e9fe974bd994df30fff2d578d065eb7fbb7d32e407b38af27fead"),
    },
}

def die(msg):
    sys.stderr.write(f"[FAIL] {msg}\n")
    sys.exit(1)

p = Path(".factory/lock.json")
if not p.is_file():
    die("Missing .factory/lock.json")
raw = p.read_text(encoding="utf-8")
try:
    lock = json.loads(raw)
except Exception as exc:
    die(f"Invalid JSON in .factory/lock.json: {exc}")
if not isinstance(lock, dict):
    die(".factory/lock.json root must be a JSON object")

required_keys = ("factory_repo", "factory_version", "factory_commit", "core_bundle_sha256", "adapters_bundle_sha256", "kits", "synced_at", "synced_by")
for key in required_keys:
    if key not in lock:
        die(f"Missing required field in lock.json: '{key}'")
extra_keys = sorted(set(lock.keys()) - set(required_keys))
if extra_keys:
    die(f"Unexpected field(s) in lock.json: {', '.join(extra_keys)}")

repo = lock["factory_repo"]
if not isinstance(repo, str) or not repo.strip():
    die("Field 'factory_repo' must be a non-empty string")
if "://" in repo and re.search(r"://[^/@\s]+:[^/@\s]+@", repo):
    die("Field 'factory_repo' must not contain embedded credentials")
if "@" in repo and "git@" not in repo[:4]:
    die("Field 'factory_repo' contains unexpected credentials")
for pattern in (r"ghp_[A-Za-z0-9]{20,}", r"github_pat_", r"AKIA[0-9A-Z]{16}", r"BEGIN [A-Z ]*PRIVATE KEY"):
    if re.search(pattern, raw):
        die("lock.json contains a token/credential-like value")
for word in ("password", "secret", "api_key", "api-key"):
    if re.search(word, raw, re.IGNORECASE):
        die(f"lock.json contains forbidden secret-like keyword: {word}")

if lock["factory_version"] != EXPECTED["factory_version"]:
    die(f"factory_version mismatch: got {lock['factory_version']!r}")
if lock["factory_commit"] != EXPECTED["factory_commit"]:
    die(f"factory_commit mismatch: got {lock['factory_commit']!r}")
if lock["core_bundle_sha256"] != EXPECTED["core_bundle_sha256"]:
    die(f"core_bundle_sha256 mismatch: got {lock['core_bundle_sha256']!r}")
if lock["adapters_bundle_sha256"] != EXPECTED["adapters_bundle_sha256"]:
    die(f"adapters_bundle_sha256 mismatch: got {lock['adapters_bundle_sha256']!r}")

synced_at = lock["synced_at"]
if not isinstance(synced_at, str) or not re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$", synced_at):
    die(f"synced_at must be an ISO8601 timestamp: got {synced_at!r}")
if not isinstance(lock["synced_by"], str) or not lock["synced_by"].strip():
    die("synced_by must be a non-empty string")

kits = lock["kits"]
if not isinstance(kits, list) or len(kits) != 2:
    die("kits must contain exactly 2 kits (web-frontend, japanese-learning)")
seen = set()
for idx, kit in enumerate(kits):
    if not isinstance(kit, dict):
        die(f"kits[{idx}] must be an object")
    for key in ("name", "version", "bundle_sha256"):
        if key not in kit or not isinstance(kit[key], str) or not kit[key].strip():
            die(f"kits[{idx}].{key} must be a non-empty string")
    name = kit["name"]
    if name not in EXPECTED["kits"]:
        die(f"Unexpected kit in lock.json: '{name}'")
    if name in seen:
        die(f"Duplicate kit in lock.json: '{name}'")
    seen.add(name)
    exp_version, exp_hash = EXPECTED["kits"][name]
    if kit["version"] != exp_version:
        die(f"Kit '{name}' version mismatch: got {kit['version']!r}")
    if kit["bundle_sha256"] != exp_hash:
        die(f"Kit '{name}' bundle_sha256 mismatch: got {kit['bundle_sha256']!r}")
if seen != set(EXPECTED["kits"].keys()):
    die("kits must include both web-frontend and japanese-learning")

sys.exit(0)
PYEOF
  then
    pass ".factory/lock.json is valid JSON and pins exact commit, core hash, adapters hash, 2 kits; no secrets/credentials found."
  else
    fail ".factory/lock.json validation failed."
  fi
fi

echo "=== 3. Run setup-worktree.sh --verify ==="
if [ -x ./scripts/setup-worktree.sh ]; then
  if ./scripts/setup-worktree.sh --verify; then
    pass "setup-worktree.sh --verify PASSED."
  else
    fail "setup-worktree.sh --verify FAILED."
  fi
else
  fail "scripts/setup-worktree.sh missing or not executable."
fi

echo "=== 4. No runtime/evidence/env tracked by Git ==="
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  fail "Not inside a Git worktree."
else
  tracked_bad="$(git ls-files | grep -E '^(\.factory/runtime/|\.factory/evidence/|\.env($|\.))' | grep -v '^\.env\.example$' || true)"
  if [ -n "$tracked_bad" ]; then
    OLD_IFS="$IFS"
    IFS='
'
    for path in $tracked_bad; do
      [ -n "$path" ] && fail "Forbidden path tracked by Git: $path"
    done
    IFS="$OLD_IFS"
  else
    pass "No .factory/runtime/**, .factory/evidence/** or .env* (except .env.example) is tracked by Git."
  fi
fi

echo "=== 5. Check .gitignore factory/runtime/evidence/env rules ==="
if git check-ignore --no-index -q .factory/runtime/probe >/dev/null 2>&1; then
  pass ".gitignore ignores .factory/runtime/."
else
  fail ".gitignore does not ignore .factory/runtime/."
fi
if git check-ignore --no-index -q .factory/evidence/probe >/dev/null 2>&1; then
  pass ".gitignore ignores .factory/evidence/."
else
  fail ".gitignore does not ignore .factory/evidence/."
fi
if git check-ignore --no-index -q .factory/lock.json >/dev/null 2>&1; then
  fail ".gitignore must NOT ignore .factory/lock.json."
else
  pass ".gitignore does not ignore .factory/lock.json."
fi
if git check-ignore --no-index -q .env >/dev/null 2>&1; then
  pass ".gitignore ignores .env."
else
  fail ".gitignore does not ignore .env."
fi
if git check-ignore --no-index -q .env.example >/dev/null 2>&1; then
  fail ".gitignore must keep !.env.example exception."
else
  pass ".gitignore keeps .env.example exception."
fi

echo "=== 6. Check internal markdown links ==="
if ! command -v python3 >/dev/null 2>&1; then
  fail "python3 is required to check markdown links"
else
  if python3 - <<'PYEOF'
import glob
import re
import sys
from pathlib import Path

repo = Path(".").resolve()
files = [Path("AGENTS.md"), Path("CLAUDE.md")]
for pattern in ("docs/01_context/*.md", "docs/02_specs/*.md", "docs/03_backlog/*.md", "tickets/*.md"):
    files.extend(Path(p) for p in sorted(glob.glob(pattern)))

link_re = re.compile(r"(?<!!)\[[^\]]*\]\(([^)]+)\)")
errors = []

for rel_file in files:
    if not rel_file.is_file():
        errors.append(f"Missing markdown file: {rel_file}")
        continue
    in_fence = False
    text = rel_file.read_text(encoding="utf-8")
    for lineno, line in enumerate(text.splitlines(), 1):
        stripped = line.lstrip()
        if stripped.startswith("```") or stripped.startswith("~~~"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        for match in link_re.finditer(line):
            target = match.group(1).strip()
            if target.startswith("<") and target.endswith(">"):
                target = target[1:-1].strip()
            if not target:
                continue
            if target.startswith(("http://", "https://", "mailto:", "#")):
                continue
            # Strip optional title and anchor.
            target = target.split('"', 1)[0].strip()
            clean = target.split("#", 1)[0]
            if not clean:
                continue
            resolved = (rel_file.parent / clean).resolve()
            if not resolved.exists():
                errors.append(f"Broken link in {rel_file}:{lineno} -> {target}")

if errors:
    for err in errors:
        sys.stderr.write(f"[FAIL] {err}\n")
    sys.exit(1)
sys.exit(0)
PYEOF
  then
    pass "Internal markdown links in factory docs/tickets resolve to existing files."
  else
    fail "Broken internal markdown link(s) found."
  fi
fi

echo "=== 7. Validate AGENTS.md Core v0.3 structure ==="
if ! command -v python3 >/dev/null 2>&1; then
  fail "python3 is required to validate AGENTS.md"
else
  if python3 - <<'PYEOF'
import re
import sys
from pathlib import Path

p = Path("AGENTS.md")
if not p.is_file():
    sys.stderr.write("[FAIL] Missing AGENTS.md\n")
    sys.exit(1)

text = p.read_text(encoding="utf-8")
lines = text.splitlines()

expected_headings = [
    "Project & Ranh giới",
    "Nguồn chuẩn & Thứ tự đọc",
    "Lệnh chuẩn & Runtime",
    "Con trỏ Model/Adapter",
    "Luật vận hành đặc thù",
    "Protected paths & Điều cấm tuyệt đối",
]

heading_re = re.compile(r"^##\s+(\d+)\.\s+(.+?)\s*$")
found = []
for line in lines:
    m = heading_re.match(line)
    if m:
        found.append((int(m.group(1)), m.group(2)))

if len(found) != 6:
    sys.stderr.write(
        f"[FAIL] AGENTS.md must have exactly 6 numbered '##' sections (found {len(found)})\n"
    )
    sys.exit(1)

for idx, ((num, title), expected) in enumerate(zip(found, expected_headings), 1):
    if num != idx:
        sys.stderr.write(
            f"[FAIL] AGENTS.md section numbering out of order: expected {idx}, found {num}\n"
        )
        sys.exit(1)
    if not title.startswith(expected):
        sys.stderr.write(
            f"[FAIL] AGENTS.md section {idx} title mismatch: "
            f"expected '{expected}', found '{title}'\n"
        )
        sys.exit(1)

if len(lines) > 80:
    sys.stderr.write(f"[FAIL] AGENTS.md must be <= 80 lines (found {len(lines)})\n")
    sys.exit(1)

# Detect exact model IDs (provider/model-id) without flagging valid adapter paths
# such as .factory/runtime/adapters/opencode/model_routing.md (preceded by '/').
model_id_re = re.compile(
    r"(?<![A-Za-z0-9_./-])(?:opencode|opencode-go|google)/[a-z0-9][a-z0-9._-]*"
)
for lineno, line in enumerate(lines, 1):
    m = model_id_re.search(line)
    if m:
        sys.stderr.write(
            f"[FAIL] AGENTS.md must not contain exact model ID: {m.group(0)!r} "
            f"(line {lineno})\n"
        )
        sys.exit(1)

for pointer in (
    ".factory/runtime/adapters/opencode/model_routing.md",
    ".factory/runtime/adapters/orca/orchestration_map.md",
):
    if pointer not in text:
        sys.stderr.write(f"[FAIL] AGENTS.md missing required adapter pointer: {pointer}\n")
        sys.exit(1)

sys.exit(0)
PYEOF
  then
    pass "AGENTS.md has 6 Core v0.3 sections, <= 80 lines, no exact model ID and points to adapter docs."
  else
    fail "AGENTS.md validation failed."
  fi
fi

echo "=== Summary ==="
if [ "$ERRORS" -gt 0 ]; then
  printf 'Verify FAILED with %d error(s).\n' "$ERRORS" >&2
  exit 1
fi
printf 'Verify PASSED.\n'
exit 0
