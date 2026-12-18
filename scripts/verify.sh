#!/usr/bin/env bash
set -u

# Verify Core v0.3 structure, skill frontmatter, required headings, AGENTS.md length &
# model ID isolation, stale refs, secret scan, asset hashes, metrics schema & fixtures,
# VERSION/CHANGELOG consistency, internal links, Spec Reader & report fixtures,
# and setup-worktree integration tests.
# Supports:
#   ./scripts/verify.sh                   (default: --mode core)
#   ./scripts/verify.sh --mode core
#   ./scripts/verify.sh --mode project <project_dir>

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

MODE="core"
PROJECT_DIR=""
if [ "${1:-}" = "--mode" ]; then
  MODE="${2:-core}"
  PROJECT_DIR="${3:-}"
fi

ERRORS=0
TMP_FIXTURE_DIR=""

cleanup() {
  if [ -n "$TMP_FIXTURE_DIR" ] && [ -d "$TMP_FIXTURE_DIR" ]; then
    rm -rf "$TMP_FIXTURE_DIR"
  fi
}
trap cleanup EXIT

fail() {
  printf '[FAIL] %s\n' "$1" >&2
  ERRORS=$((ERRORS + 1))
}

warn() {
  printf '[WARN] %s\n' "$1" >&2
}

pass() {
  printf '[OK]   %s\n' "$1"
}

check_agents_file() {
  local agents_path="$1"
  local line_count
  line_count="$(wc -l < "$agents_path" | tr -d '[:space:]')"
  if [ "$line_count" -gt 80 ]; then
    fail "$agents_path exceeds BLOCK limit of 80 lines (found $line_count)"
  elif [ "$line_count" -gt 60 ]; then
    warn "$agents_path exceeds WARN limit of 60 lines (found $line_count)"
  else
    pass "$agents_path line count OK ($line_count <= 60 lines)."
  fi
  if grep -Eq '(^|[^a-zA-Z0-9_/-])opencode(-go)?/(deepseek|glm|mimo|qwen|claude|gpt|gemini|kimi|minimax|grok|hy4|step|longcat|nemotron|big-pickle)[a-z0-9._-]*' "$agents_path"; then
    fail "$agents_path must not duplicate exact model IDs from Adapter"
  fi
}

if [ "$MODE" = "project" ]; then
  if [ -z "$PROJECT_DIR" ] || [ ! -d "$PROJECT_DIR" ]; then
    fail "Project mode requires an existing directory: ./scripts/verify.sh --mode project <dir>"
    exit 1
  fi
  echo "=== Project Mode Verify: $PROJECT_DIR ==="
  if [ -f "$PROJECT_DIR/AGENTS.md" ]; then
    check_agents_file "$PROJECT_DIR/AGENTS.md"
  else
    fail "Missing AGENTS.md in $PROJECT_DIR"
  fi
  if [ -x "$PROJECT_DIR/scripts/setup-worktree.sh" ]; then
    if "$PROJECT_DIR/scripts/setup-worktree.sh" --verify; then
      pass "Project runtime verified via setup-worktree.sh --verify."
    else
      fail "Project setup-worktree.sh --verify FAILED."
    fi
  else
    fail "Missing executable scripts/setup-worktree.sh in $PROJECT_DIR"
  fi

  # Check project tickets: README refs, 4-item close checklist, and metrics.json schema
  SCHEMA_PATH="$PROJECT_DIR/.factory/runtime/core/schemas/ticket_metrics.schema.json"
  if [ ! -f "$SCHEMA_PATH" ]; then
    SCHEMA_PATH="$REPO_ROOT/core/schemas/ticket_metrics.schema.json"
  fi
  if python3 - "$PROJECT_DIR" "$SCHEMA_PATH" <<'PYEOF'
import json, re, sys
from pathlib import Path

proj_dir = Path(sys.argv[1]).resolve()
schema_path = Path(sys.argv[2]).resolve()
schema = json.loads(schema_path.read_text(encoding="utf-8"))
required = set(schema["required"])
allowed_props = set(schema["properties"].keys())
stage_schema = schema["properties"]["stages"]["items"]
stage_req = set(stage_schema["required"])
stage_props = set(stage_schema["properties"].keys())
ISO_TZ_RE = re.compile(r"^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(Z|[+-][0-9]{2}:[0-9]{2})$")

def validate_metrics(path: Path) -> list:
    errs = []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        return [f"invalid JSON: {exc}"]
    if not isinstance(data, dict):
        return ["root must be object"]
    missing = required - set(data.keys())
    if missing:
        errs.append(f"missing required: {sorted(missing)}")
    extra = set(data.keys()) - allowed_props
    if extra:
        errs.append(f"unexpected fields: {sorted(extra)}")
    if "schema_version" in data and data["schema_version"] not in ("0.3", "1.0", "1.1"):
        errs.append("invalid schema_version")
    if "risk_level" in data and data["risk_level"] not in ("A1", "A2", "A3"):
        errs.append("invalid risk_level")
    if "closed_at" in data and not ISO_TZ_RE.match(str(data["closed_at"])):
        errs.append("invalid closed_at")
    if "active_mins" in data and (not isinstance(data["active_mins"], (int, float)) or isinstance(data["active_mins"], bool) or data["active_mins"] < 0):
        errs.append("invalid active_mins")
    if "uat_defect_escape" in data and (not isinstance(data["uat_defect_escape"], int) or isinstance(data["uat_defect_escape"], bool) or data["uat_defect_escape"] < 0):
        errs.append("invalid uat_defect_escape")
    tm = data.get("token_mode")
    tu = data.get("token_uncached_out")
    if tm == "actual" and (not isinstance(tu, int) or isinstance(tu, bool) or tu < 0):
        errs.append("token_mode=actual requires non-negative integer token_uncached_out")
    if tm == "unavailable" and tu is not None:
        errs.append("token_mode=unavailable requires token_uncached_out to be null/omitted")
    if "stages" in data:
        if not isinstance(data["stages"], list):
            errs.append("stages must be array")
        else:
            for idx, st in enumerate(data["stages"]):
                if not isinstance(st, dict):
                    errs.append(f"stages[{idx}] must be object")
                    continue
                if stage_req - set(st.keys()):
                    errs.append(f"stages[{idx}] missing required fields")
                if set(st.keys()) - stage_props:
                    errs.append(f"stages[{idx}] unexpected fields")
                if st.get("role") not in ("Lead", "Builder", "Reviewer", "Arbitrator"):
                    errs.append(f"stages[{idx}] invalid role")
    return errs

ticket_roots = [p for p in (proj_dir / "docs" / "03_tasks" / "tickets", proj_dir / "tickets") if p.is_dir()]
errors = 0
warnings = 0
checked_tickets = 0

for troot in ticket_roots:
    for tdir in sorted(troot.iterdir()):
        if not tdir.is_dir():
            continue
        readme = tdir / "README.md"
        if not readme.is_file():
            continue
        checked_tickets += 1
        text = readme.read_text(encoding="utf-8")

        # 1) Check markdown links in README.md exist
        for m in re.finditer(r"\[[^\]]+\]\(([^)]+)\)", text):
            target = m.group(1).strip().split("#")[0]
            if not target or target.startswith(("http://", "https://", "mailto:")):
                continue
            if not (tdir / target).exists() and not (proj_dir / target).exists():
                sys.stderr.write(f"[FAIL] Broken README ref in {readme}: {target}\n")
                errors += 1

        # 2) Validate metrics.json if present (hard FAIL on invalid schema)
        mfile = tdir / "metrics.json"
        if mfile.is_file():
            merrs = validate_metrics(mfile)
            if merrs:
                sys.stderr.write(f"[FAIL] Invalid metrics.json in {tdir.name}: {'; '.join(merrs)}\n")
                errors += 1

        # 3) If ticket is marked done, verify 4-item close checklist
        is_done = bool(re.search(r"(?im)^(status:\s*done\b|trạng thái:\s*`?done`?\b)", text))
        if is_done:
            if not re.search(r"\b[0-9a-f]{7,40}\b", text):
                sys.stderr.write(f"[FAIL] Done ticket {tdir.name} README.md missing merge SHA\n")
                errors += 1
            exec_log = tdir / "execution-log.md"
            if not exec_log.is_file() or not re.search(r"(?i)(merge|đóng|done|close)", exec_log.read_text(encoding="utf-8")):
                sys.stderr.write(f"[FAIL] Done ticket {tdir.name} missing close/merge entry in execution-log.md\n")
                errors += 1
            if not mfile.is_file():
                sys.stderr.write(f"[WARN] Legacy done ticket {tdir.name} missing metrics.json (WARN for pre-0.3.1 tickets)\n")
                warnings += 1

print(f"[OK]   Checked {checked_tickets} ticket folder(s) (errors={errors}, warnings={warnings}).")
sys.exit(1 if errors > 0 else 0)
PYEOF
  then
    pass "Project ticket refs, 4-item close checklist & metrics.json checks PASSED."
  else
    fail "Project ticket/metrics checks FAILED."
  fi

  if [ "$ERRORS" -gt 0 ]; then
    printf 'Project Verify FAILED with %d error(s).\n' "$ERRORS" >&2
    exit 1
  fi
  printf 'Project Verify PASSED.\n'
  exit 0
fi

cd "$REPO_ROOT" || exit 1

REQUIRED_FILES="
VERSION
CHANGELOG.md
README.md
core/roles.md
core/workflow.md
core/knowledge_loop.md
core/evidence_and_security.md
core/kit_contract.md
core/resource_policy.md
core/guides/manual_init_checklist.md
core/guides/qa_and_traceability.md
core/schemas/ticket_metrics.schema.json
core/schemas/fixtures/valid_metrics_legacy_03.json
core/schemas/fixtures/valid_metrics_a2.json
core/schemas/fixtures/valid_metrics_a3.json
core/schemas/fixtures/valid_metrics_v11_stages.json
core/schemas/fixtures/invalid_metrics_missing_req.json
core/schemas/fixtures/invalid_metrics_fake_token.json
core/schemas/fixtures/invalid_metrics_bad_stage.json
core/templates/AGENTS.template.md
core/templates/intent_brief.template.md
core/templates/report.template.md
core/templates/project/lock.template.json
core/templates/project/setup-worktree.template.sh
core/templates/ticket.template.md
core/templates/ticket-a3.template.md
core/templates/spec.template.md
core/templates/handoff.template.md
core/templates/kit/README.template.md
core/templates/kit/rules.template.md
core/templates/kit/qa_checklist.template.md
core/templates/kit/kit_issue.template.md
core/skills/factory-lead/SKILL.md
core/skills/independent-reviewer/SKILL.md
core/skills/knowledge-distiller/SKILL.md
core/skills/spec-reader/SKILL.md
core/tools/metrics-snapshot/snapshot_metrics.py
core/tools/metrics-snapshot/fixtures/s1.json
core/tools/metrics-snapshot/fixtures/s2.json
core/tools/spec-reader/build_spec_html.py
core/tools/spec-reader/template.html
core/tools/spec-reader/assets/marked.min.js
core/tools/spec-reader/assets/mermaid.min.js
core/tools/spec-reader/fixtures/valid_spec.md
core/tools/spec-reader/fixtures/invalid_missing_meta.md
core/tools/spec-reader/fixtures/xss_raw_html.md
adapters/manual/fallback_guide.md
adapters/manual/HANDOFF.template.md
adapters/orca/orchestration_map.md
adapters/opencode/model_routing.md
kits/web-frontend/skills/web-qa/SKILL.md
kits/web-frontend/templates/test-plan.template.md
kits/web-frontend/templates/evidence.template.md
kits/web-frontend/verify/README.md
scripts/verify.sh
tests/setup_worktree_test.sh
"

echo "=== 1. Checking required files (exist & non-empty) ==="
FILE_COUNT=0
for rel in $REQUIRED_FILES; do
  FILE_COUNT=$((FILE_COUNT + 1))
  if [ ! -f "$rel" ]; then
    fail "Missing required file: $rel"
  elif [ ! -s "$rel" ]; then
    fail "Empty required file: $rel"
  fi
done
if [ -e "core/skills/ticket-planner" ]; then
  fail "Deprecated skill directory still exists: core/skills/ticket-planner"
fi
if [ ! -f ".gitignore" ] || [ ! -s ".gitignore" ]; then
  fail "Missing or empty .gitignore"
fi
for exe in scripts/verify.sh core/templates/project/setup-worktree.template.sh tests/setup_worktree_test.sh core/tools/metrics-snapshot/snapshot_metrics.py; do
  if [ ! -x "$exe" ]; then
    fail "$exe is not executable"
  fi
done
if [ "$ERRORS" -eq 0 ]; then
  pass "All $FILE_COUNT required files exist/non-empty, .gitignore & executables OK."
fi

echo "=== 2. Checking YAML frontmatter of 4 Core skills ==="
check_skill_frontmatter() {
  local skill_name="$1"
  local skill_file="core/skills/$skill_name/SKILL.md"
  if ! awk -v expected="$skill_name" '
    NR == 1 && $0 != "---" { exit 1 }
    NR > 1 && $0 == "---" { found_end = 1; exit }
    /^name:[[:space:]]*/ {
      val = $0
      sub(/^name:[[:space:]]*/, "", val)
      gsub(/[[:space:]]+$/, "", val)
      if (val == expected) has_name = 1
    }
    /^description:[[:space:]]*.+/ { has_desc = 1 }
    END { if (!found_end || !has_name || !has_desc) exit 1 }
  ' "$skill_file"; then
    fail "Invalid or incomplete YAML frontmatter in $skill_file"
  fi
}

for s in factory-lead independent-reviewer knowledge-distiller spec-reader; do
  check_skill_frontmatter "$s"
done
if [ "$ERRORS" -eq 0 ]; then
  pass "All 4 Core skills have valid YAML frontmatter."
fi

echo "=== 3. Checking required headings, AGENTS.template.md & stale/scope rules ==="
check_pattern() {
  local file="$1"
  local pattern="$2"
  local desc="$3"
  if ! grep -Eq "$pattern" "$file"; then
    fail "Missing required heading/field ($desc) in $file"
  fi
}

check_pattern "core/roles.md" "^## 2\. Ma trận phân cấp nguồn chân lý" "Precedence Matrix"
check_pattern "core/roles.md" "^## 3\. Ma trận tự chủ" "Ma trận tự chủ"
check_pattern "core/roles.md" "^## 4\. Ủy quyền vắng mặt" "Ủy quyền vắng mặt"
check_pattern "core/roles.md" "Cổng 2" "Owner Cổng 2 in roles.md"
check_pattern "core/workflow.md" "^## 2\. State Machine Ticket" "Ticket State Machine"
check_pattern "core/workflow.md" "^## 3\. Phân tầng mức rủi ro" "Phân tầng mức rủi ro & Review"
check_pattern "core/workflow.md" "^## 5\. Mô hình nhánh Git" "Mô hình nhánh Git"
check_pattern "core/workflow.md" "^## 6\. Vòng tri thức" "Luật số 2"
check_pattern "core/workflow.md" "Cổng 2" "Owner Cổng 2 in workflow.md"
check_pattern "core/resource_policy.md" "^## 3\. Nguyên tắc Routing & Fallback Model" "Model Routing & Fallback Principles"
check_pattern "core/resource_policy.md" "Nạp ngữ cảnh theo tầng" "Tiered Context Loading"
check_pattern "core/evidence_and_security.md" "^## 4\. Chính sách Plugin, MCP" "Plugin/MCP Policy"
check_pattern "core/guides/qa_and_traceability.md" "^## 2\. QA 5 Tầng" "5-layer QA Guide"
check_pattern "core/templates/spec.template.md" "^## Tổng quan duyệt nhanh" "Spec Layer 1"
check_pattern "core/templates/spec.template.md" "^## Đặc tả thi công" "Spec Layer 2"
check_pattern "core/templates/ticket.template.md" "^## 8\. Block đóng Ticket" "Compact Ticket Close Block"
check_pattern "core/templates/ticket-a3.template.md" "final_commit_sha" "A3 single-file required fields"
check_pattern "core/templates/handoff.template.md" "^## Khối 1:" "Handoff Khối 1"
check_pattern "core/templates/handoff.template.md" "^## Khối 2:" "Handoff Khối 2"
check_pattern "core/templates/handoff.template.md" "^## Khối 3:" "Handoff Khối 3"
check_pattern "core/templates/report.template.md" "Ví dụ Tốt" "Report template good/bad examples"
check_pattern "core/skills/spec-reader/SKILL.md" "\.factory/runtime/core/tools/spec-reader/build_spec_html\.py" "Dual run paths in spec-reader SKILL.md"
check_pattern "core/tools/spec-reader/template.html" "sanitizeParsedHtml" "HTML sanitizer in template.html"
check_pattern "core/tools/spec-reader/template.html" "wrapTechSpecLayer" "Layer 2 auto-collapse in template.html"
check_pattern "adapters/orca/orchestration_map.md" "scripts/setup-worktree\.sh" "setup-worktree preflight fallback"
check_pattern "core/workflow.md" "Checklist đóng ticket 4 việc" "4-item ticket close checklist"
check_pattern "core/workflow.md" "Verdict \`Reviewer\` gắn commit" "Commit-bound Reviewer verdict"
check_pattern "adapters/orca/orchestration_map.md" "họ GLM trong OpenCode" "GLM Reviewer in Orca map"
check_pattern "adapters/opencode/model_routing.md" "opencode-go/muse-ember-1\.1" "Muse Ember default Builder in Adapter"
check_pattern "kits/web-frontend/skills/web-qa/SKILL.md" "trả hồ sơ" "Reviewer return-on-missing-evidence in web-qa"
check_pattern "adapters/orca/orchestration_map.md" "SSH key chỉ đọc" "Intentional read-only SSH push guard in Orca map"
check_pattern "core/kit_contract.md" "adapters_bundle_sha256" "adapters_bundle_sha256 documented in kit_contract"
check_pattern "core/guides/manual_init_checklist.md" "adapters_bundle_sha256" "adapters_bundle_sha256 documented in manual_init_checklist"

check_agents_file "core/templates/AGENTS.template.md"

# Ensure no exact OpenCode model IDs leak into Core rules/templates (excluding schema fixture examples)
if grep -rnE '(^|[^a-zA-Z0-9_/-])opencode(-go)?/(deepseek|glm|mimo|qwen|claude|gpt|gemini|kimi|minimax|grok|hy4|step|longcat|nemotron|big-pickle)[a-z0-9._-]*' core/roles.md core/workflow.md core/resource_policy.md core/evidence_and_security.md core/templates/ core/skills/ core/guides/ >/dev/null 2>&1; then
  fail "Exact OpenCode model ID leaked into Core (must reside only in adapters/)"
fi

# Stale reference check in Core (no deprecated roles, hardcoded owner name, or legacy Release branch)
if grep -rnE 'ticket-planner|Human Gatekeeper|Agent thứ tư|\bPhong\b|nhánh `Release`' core/ >/dev/null 2>&1; then
  fail "Stale reference (ticket-planner / Human Gatekeeper / Agent thứ tư / Phong / nhánh Release) found in core/"
fi

# Ensure no Hiragna project-specific business rules leaked into Core
if grep -rniE '\bhiragna\b' core/roles.md core/workflow.md core/resource_policy.md core/evidence_and_security.md core/templates/ core/skills/ >/dev/null 2>&1; then
  fail "Project-specific name 'hiragna' found in Core rules/templates/skills"
fi

if [ "$ERRORS" -eq 0 ]; then
  pass "All required headings, AGENTS.template.md, isolation & stale-ref checks passed."
fi

echo "=== 4. Checking vendored Spec Reader asset versions & hashes ==="
MARKED_EXPECTED_SHA="934e3e36e9e2da0afb1a6e75075bb0f09af05293a844e84a7477ef40911c349a"
MERMAID_EXPECTED_SHA="a43bc1afd446f9c4cc66ac5dd45d02e8d65e26fc5344ec0ef787f88d6ddb6f9e"

compute_sha256() {
  if command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | awk '{print $1}'
  else
    sha256sum "$1" | awk '{print $1}'
  fi
}

MARKED_ACTUAL_SHA="$(compute_sha256 core/tools/spec-reader/assets/marked.min.js)"
MERMAID_ACTUAL_SHA="$(compute_sha256 core/tools/spec-reader/assets/mermaid.min.js)"

if [ "$MARKED_ACTUAL_SHA" != "$MARKED_EXPECTED_SHA" ]; then
  fail "marked.min.js SHA256 mismatch"
fi
if [ "$MERMAID_ACTUAL_SHA" != "$MERMAID_EXPECTED_SHA" ]; then
  fail "mermaid.min.js SHA256 mismatch"
fi
if ! grep -q "$MARKED_EXPECTED_SHA" core/tools/spec-reader/build_spec_html.py || \
   ! grep -q "$MERMAID_EXPECTED_SHA" core/tools/spec-reader/build_spec_html.py || \
   ! grep -q "$MARKED_EXPECTED_SHA" core/skills/spec-reader/SKILL.md || \
   ! grep -q "$MERMAID_EXPECTED_SHA" core/skills/spec-reader/SKILL.md; then
  fail "Asset SHA256 not consistently recorded in build_spec_html.py and spec-reader/SKILL.md"
fi
if [ "$ERRORS" -eq 0 ]; then
  pass "Vendored marked.min.js (15.0.7) and mermaid.min.js (11.4.1) hashes verified."
fi

echo "=== 5. Scanning repo for basic secret patterns (no secret values printed) ==="
SECRET_REGEX='(AKIA[0-9A-Z]{16}|-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----|ghp_[A-Za-z0-9]{36}|sk-[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{35})'
SECRET_HITS=0
while IFS= read -r f; do
  [ "$f" = "./scripts/verify.sh" ] && continue
  if grep -Eq "$SECRET_REGEX" "$f" 2>/dev/null; then
    fail "Potential secret pattern detected in $f (value redacted)"
    SECRET_HITS=$((SECRET_HITS + 1))
  fi
done < <(find . -type f -not -path './.git/*' -not -path './core/tools/spec-reader/assets/*' | sort)
if [ "$SECRET_HITS" -eq 0 ]; then
  pass "Basic secret scan clean."
fi

echo "=== 6. Validating ticket_metrics.schema.json & fixtures (self-test) ==="
if python3 - <<'PYEOF'
import json, re, sys
from pathlib import Path

schema = json.loads(Path("core/schemas/ticket_metrics.schema.json").read_text(encoding="utf-8"))
required = set(schema["required"])
allowed_props = set(schema["properties"].keys())
stage_schema = schema["properties"]["stages"]["items"]
stage_req = set(stage_schema["required"])
stage_props = set(stage_schema["properties"].keys())
ISO_TZ_RE = re.compile(r"^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(Z|[+-][0-9]{2}:[0-9]{2})$")

def validate(path_str: str) -> list[str]:
    errs = []
    data = json.loads(Path(path_str).read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        return ["root must be object"]
    missing = required - set(data.keys())
    if missing:
        errs.append(f"missing required: {sorted(missing)}")
    extra = set(data.keys()) - allowed_props
    if extra:
        errs.append(f"unexpected fields: {sorted(extra)}")
    if "schema_version" in data and data["schema_version"] not in ("0.3", "1.0", "1.1"):
        errs.append("invalid schema_version (must be '0.3', '1.0', or '1.1')")
    if "risk_level" in data and data["risk_level"] not in ("A1", "A2", "A3"):
        errs.append("invalid risk_level")
    if "closed_at" in data and not ISO_TZ_RE.match(str(data["closed_at"])):
        errs.append("invalid closed_at (must be ISO 8601 with timezone)")
    if "active_mins" in data and (not isinstance(data["active_mins"], (int, float)) or isinstance(data["active_mins"], bool) or data["active_mins"] < 0):
        errs.append("invalid active_mins")
    for tf in ("elapsed_mins_excl_owner_wait", "role_effort_mins"):
        if tf in data and data[tf] is not None and (not isinstance(data[tf], (int, float)) or isinstance(data[tf], bool) or data[tf] < 0):
            errs.append(f"invalid {tf}")
    if "uat_defect_escape" in data and (not isinstance(data["uat_defect_escape"], int) or isinstance(data["uat_defect_escape"], bool) or data["uat_defect_escape"] < 0):
        errs.append("invalid uat_defect_escape (must be integer >= 0)")
    tm = data.get("token_mode")
    tu = data.get("token_uncached_out")
    if tm == "actual" and (not isinstance(tu, int) or isinstance(tu, bool) or tu < 0):
        errs.append("token_mode=actual requires non-negative integer token_uncached_out")
    if tm == "unavailable" and tu is not None:
        errs.append("token_mode=unavailable requires token_uncached_out to be null/omitted")
    if "stages" in data:
        if not isinstance(data["stages"], list):
            errs.append("stages must be array")
        else:
            for idx, st in enumerate(data["stages"]):
                if not isinstance(st, dict):
                    errs.append(f"stages[{idx}] must be object")
                    continue
                st_missing = stage_req - set(st.keys())
                if st_missing:
                    errs.append(f"stages[{idx}] missing: {sorted(st_missing)}")
                st_extra = set(st.keys()) - stage_props
                if st_extra:
                    errs.append(f"stages[{idx}] extra: {sorted(st_extra)}")
                if st.get("role") not in ("Lead", "Builder", "Reviewer", "Arbitrator"):
                    errs.append(f"stages[{idx}] invalid role")
                if not isinstance(st.get("model"), str) or not st.get("model", "").strip():
                    errs.append(f"stages[{idx}] invalid model")
                for ts_k in ("started_at", "ended_at"):
                    if ts_k in st and not ISO_TZ_RE.match(str(st[ts_k])):
                        errs.append(f"stages[{idx}] invalid {ts_k}")
                am = st.get("active_mins")
                if not isinstance(am, (int, float)) or isinstance(am, bool) or am < 0:
                    errs.append(f"stages[{idx}] invalid active_mins")
                cp = st.get("context_peak_pct")
                if cp is not None and (not isinstance(cp, (int, float)) or isinstance(cp, bool) or cp < 0 or cp > 100):
                    errs.append(f"stages[{idx}] invalid context_peak_pct")
                if "context_mode" in st and st["context_mode"] not in ("actual", "estimated", "unavailable"):
                    errs.append(f"stages[{idx}] invalid context_mode")
    return errs

for valid_f in (
    "core/schemas/fixtures/valid_metrics_legacy_03.json",
    "core/schemas/fixtures/valid_metrics_a2.json",
    "core/schemas/fixtures/valid_metrics_a3.json",
    "core/schemas/fixtures/valid_metrics_v11_stages.json",
):
    e = validate(valid_f)
    if e:
        print(f"Valid fixture failed {valid_f}: {e}", file=sys.stderr)
        sys.exit(1)

for invalid_f in (
    "core/schemas/fixtures/invalid_metrics_missing_req.json",
    "core/schemas/fixtures/invalid_metrics_fake_token.json",
    "core/schemas/fixtures/invalid_metrics_bad_stage.json",
):
    e = validate(invalid_f)
    if not e:
        print(f"Invalid fixture unexpectedly passed {invalid_f}", file=sys.stderr)
        sys.exit(1)
PYEOF
then
  pass "ticket_metrics.schema.json valid/invalid fixture self-tests PASSED."
else
  fail "ticket_metrics.schema.json validation self-tests FAILED."
fi

echo "=== 7. Checking VERSION and CHANGELOG.md consistency ==="
if [ -f "VERSION" ] && [ -f "CHANGELOG.md" ]; then
  VERSION_VAL="$(tr -d '[:space:]' < VERSION)"
  if printf '%s' "$VERSION_VAL" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$'; then
    pass "VERSION format is valid: '$VERSION_VAL'"
  else
    fail "VERSION has invalid format: '$VERSION_VAL'"
  fi

  BASE_VER="${VERSION_VAL%%-*}"
  MINOR_VER="${BASE_VER%.*}"
  IS_DRAFT=0
  case "$VERSION_VAL" in
    *-draft) IS_DRAFT=1 ;;
  esac

  if grep -Eq "^##[[:space:]]+.*(${VERSION_VAL}|${BASE_VER}|v${MINOR_VER})" CHANGELOG.md; then
    pass "CHANGELOG.md contains entry matching version '$VERSION_VAL'"
  elif [ "$IS_DRAFT" -eq 1 ] && grep -Eq "^##[[:space:]]+.*Unreleased" CHANGELOG.md; then
    pass "CHANGELOG.md contains 'Unreleased' entry for draft version '$VERSION_VAL'"
  else
    fail "CHANGELOG.md missing heading matching '$VERSION_VAL' (or 'Unreleased' for draft)"
  fi
fi

echo "=== 8. Checking internal markdown links ==="
LINK_ERRORS=0
while IFS= read -r md_file; do
  md_dir="$(dirname "$md_file")"
  targets="$(awk '
    BEGIN { in_code = 0 }
    /^[[:space:]]*```/ { in_code = !in_code; next }
    in_code { next }
    {
      line = $0
      while (match(line, /\[[^]]+\]\([^)]+\)/)) {
        seg = substr(line, RSTART, RLENGTH)
        line = substr(line, RSTART + RLENGTH)
        sub(/^\[[^]]+\]\(/, "", seg)
        sub(/\)$/, "", seg)
        print seg
      }
    }
  ' "$md_file")"

  while IFS= read -r target; do
    [ -z "$target" ] && continue
    case "$target" in
      http://*|https://*|mailto:*|\#*)
        continue
        ;;
    esac
    clean_target="${target%%#*}"
    [ -z "$clean_target" ] && continue

    if [ ! -e "$md_dir/$clean_target" ]; then
      fail "Broken link in $md_file -> $target (resolved: $md_dir/$clean_target)"
      LINK_ERRORS=$((LINK_ERRORS + 1))
    fi
  done <<< "$targets"
done < <(find . -name '*.md' -not -path './.git/*' -not -path './core/tools/spec-reader/fixtures/*' | sort)

if [ "$LINK_ERRORS" -eq 0 ]; then
  pass "All internal markdown links resolve to existing files."
fi

echo "=== 9. Running Spec Reader & Report fixture self-tests (out-of-repo) ==="
TMP_FIXTURE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/sf-verify-fixtures.XXXXXX")"

# 9a. Spec Reader valid fixture (must have >= 2 flows with mermaid diagrams & Layer 2 heading)
SPEC_VALID_OUT="$TMP_FIXTURE_DIR/valid_spec.html"
MERMAID_COUNT="$(grep -c '^```mermaid' core/tools/spec-reader/fixtures/valid_spec.md || true)"
if [ "$MERMAID_COUNT" -lt 2 ]; then
  fail "valid_spec.md must contain at least 2 mermaid flow diagrams (found $MERMAID_COUNT)"
fi
if python3 core/tools/spec-reader/build_spec_html.py core/tools/spec-reader/fixtures/valid_spec.md "$SPEC_VALID_OUT" && [ -s "$SPEC_VALID_OUT" ]; then
  if grep -q "SPEC-DEMO-001" "$SPEC_VALID_OUT" && grep -q "FLOW-01" "$SPEC_VALID_OUT" && grep -q "FLOW-02" "$SPEC_VALID_OUT" && grep -q "Đặc tả thi công" "$SPEC_VALID_OUT"; then
    pass "Spec Reader valid fixture (2 flows + 2 layers) built self-contained HTML."
  else
    fail "Spec Reader valid HTML missing expected 2-flow / 2-layer content."
  fi
else
  fail "Spec Reader failed on valid_spec.md."
fi

# 9b. Spec Reader invalid fixture (negative self-test)
SPEC_INVALID_OUT="$TMP_FIXTURE_DIR/invalid_spec.html"
if python3 core/tools/spec-reader/build_spec_html.py core/tools/spec-reader/fixtures/invalid_missing_meta.md "$SPEC_INVALID_OUT" 2>/dev/null; then
  fail "Spec Reader unexpectedly succeeded on invalid_missing_meta.md."
elif [ -e "$SPEC_INVALID_OUT" ]; then
  fail "Spec Reader created output file for invalid_missing_meta.md."
else
  pass "Spec Reader rejected invalid_missing_meta.md without creating output."
fi

# 9b2. Spec Reader XSS / raw HTML sanitization self-test
SPEC_XSS_OUT="$TMP_FIXTURE_DIR/xss_raw_html.html"
if python3 core/tools/spec-reader/build_spec_html.py core/tools/spec-reader/fixtures/xss_raw_html.md "$SPEC_XSS_OUT" && [ -s "$SPEC_XSS_OUT" ]; then
  if grep -q "docBody.innerHTML = window.marked.parse" core/tools/spec-reader/template.html; then
    fail "template.html still assigns marked.parse directly to docBody.innerHTML"
  elif command -v node >/dev/null 2>&1; then
    if node -e '
      const fs = require("fs");
      const marked = require("./core/tools/spec-reader/assets/marked.min.js");
      const md = fs.readFileSync("./core/tools/spec-reader/fixtures/xss_raw_html.md", "utf8");
      const esc = (s) => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'"'"'/g,"&#39;");
      marked.use({ renderer: { html(t) { const r = typeof t === "string" ? t : (t && (t.raw || t.text)) || ""; return "<pre><code>" + esc(r) + "</code></pre>\n"; } } });
      const out = marked.parse(md, { gfm: true, breaks: false });
      const withoutCodeBlocks = out.replace(/<pre><code>[\s\S]*?<\/code><\/pre>/g, "");
      if (/<script\b/i.test(withoutCodeBlocks) || /<img\b/i.test(withoutCodeBlocks) || /\sonerror\s*=/i.test(withoutCodeBlocks) || /\sonclick\s*=/i.test(withoutCodeBlocks)) {
        process.exit(1);
      }
    '; then
      pass "Spec Reader XSS raw HTML fixture neutralized (no executable script/event handlers)."
    else
      fail "Spec Reader XSS raw HTML fixture left executable HTML/event handler."
    fi
  else
    pass "Spec Reader XSS raw HTML fixture built with sanitizer in template.html."
  fi
else
  fail "Spec Reader failed on xss_raw_html.md."
fi

# 9c. Report structure self-test (no prose/style grading)
validate_report_structure() {
  local report_file="$1"
  local main_body
  if ! grep -q '^---$' "$report_file"; then
    return 1
  fi
  main_body="$(awk '/^---$/{exit} {print}' "$report_file")"
  for label in "Kết luận:" "Đã xong:" "Kẹt/rủi ro:" "Bước tiếp theo:"; do
    if ! printf '%s\n' "$main_body" | grep -q "$label"; then
      return 1
    fi
  done
  if ! printf '%s\n' "$main_body" | grep -Eq "Cần (Owner )?quyết:"; then
    return 1
  fi
  if ! awk 'found{print} /^---$/{found=1}' "$report_file" | grep -q "Chi tiết kỹ thuật"; then
    return 1
  fi
  if printf '%s\n' "$main_body" | grep -Eq '([A-Z][0-9]{3}|[0-9a-f]{7,40}|core/|adapters/|scripts/|`[^`]+/[^`]+`)'; then
    return 1
  fi
  return 0
}

cat > "$TMP_FIXTURE_DIR/good_report.md" <<'EOF'
**Kết luận:** Đã hoàn thành nâng cấp khung vận hành mới và sẵn sàng để duyệt.

**Đã xong:**
- Chuẩn hóa vai trò và quy trình phối hợp giữa các bên.
- Bổ sung mẫu báo cáo gọn và nâng cấp quy trình kiểm tra chéo.

**Kẹt/rủi ro:**
- Không có.

**Cần Owner quyết:**
- Duyệt kết quả kiểm tra độc lập trước khi gộp vào nhánh chính.

**Bước tiếp theo:**
- Chờ xác nhận duyệt để hoàn tất phát hành.

---

### Chi tiết kỹ thuật
- Branch: release/v0.3.0-draft
- Commit: deadbeef
EOF

cat > "$TMP_FIXTURE_DIR/bad_report.md" <<'EOF'
**Kết luận:** Đã xong C010-C013 tại `f4a6731` trong `core/roles.md`.
**Đã xong:**
- Xong hết.
**Kẹt/rủi ro:**
- Không.
**Cần Owner quyết:**
- Duyệt.
**Bước tiếp theo:**
- Merge.
EOF

if validate_report_structure "$TMP_FIXTURE_DIR/good_report.md"; then
  pass "Good report fixture passed structural check."
else
  fail "Good report fixture unexpectedly failed structural check."
fi

if validate_report_structure "$TMP_FIXTURE_DIR/bad_report.md"; then
  fail "Bad report fixture unexpectedly passed structural check."
else
  pass "Bad report fixture rejected as expected."
fi

# 9d. snapshot_metrics.py self-test (mock s1/s2 -> append to metrics.json -> validate v1.1)
cp core/schemas/fixtures/valid_metrics_a2.json "$TMP_FIXTURE_DIR/snap_metrics.json"
if python3 core/tools/metrics-snapshot/snapshot_metrics.py diff \
    --s1 core/tools/metrics-snapshot/fixtures/s1.json \
    --s2 core/tools/metrics-snapshot/fixtures/s2.json \
    --role Builder --model opencode-go/muse-ember-1.1 \
    --session-id ses-self-test --append-metrics "$TMP_FIXTURE_DIR/snap_metrics.json" >/dev/null \
  && python3 - "$TMP_FIXTURE_DIR/snap_metrics.json" <<'PYEOF'
import json, sys
d = json.load(open(sys.argv[1], encoding="utf-8"))
assert d["schema_version"] == "1.1"
assert len(d["stages"]) == 1
st = d["stages"][0]
assert st["tokens_in"] == 42000 and st["tokens_out"] == 5200 and st["tokens_cache"] == 31000
assert st["tool_calls"] == 14 and st["active_mins"] == 12.0
PYEOF
then
  pass "snapshot_metrics.py diff & append self-test PASSED."
else
  fail "snapshot_metrics.py self-test FAILED."
fi

# 9e. --mode project self-test (good project PASS + legacy WARN; bad project FAIL)
GOOD_PROJ="$TMP_FIXTURE_DIR/good_proj"
mkdir -p "$GOOD_PROJ/scripts" "$GOOD_PROJ/tickets/T100-good" "$GOOD_PROJ/tickets/T099-legacy"
cp core/templates/AGENTS.template.md "$GOOD_PROJ/AGENTS.md"
printf '#!/usr/bin/env bash\nexit 0\n' > "$GOOD_PROJ/scripts/setup-worktree.sh"
chmod +x "$GOOD_PROJ/scripts/setup-worktree.sh"
printf 'status: done\nmerge_sha: abc1234\nSee [plan](plan.md)\n' > "$GOOD_PROJ/tickets/T100-good/README.md"
printf '# plan\n' > "$GOOD_PROJ/tickets/T100-good/plan.md"
printf '| 2026-12-18 | Lead | merge & close |\n' > "$GOOD_PROJ/tickets/T100-good/execution-log.md"
cp core/schemas/fixtures/valid_metrics_v11_stages.json "$GOOD_PROJ/tickets/T100-good/metrics.json"
printf 'status: done\nmerge_sha: def5678\n' > "$GOOD_PROJ/tickets/T099-legacy/README.md"
printf '| 2026-12-16 | Lead | done merge |\n' > "$GOOD_PROJ/tickets/T099-legacy/execution-log.md"

if bash scripts/verify.sh --mode project "$GOOD_PROJ" >/dev/null 2>&1; then
  pass "--mode project self-test (good project + legacy WARN) PASSED."
else
  fail "--mode project self-test unexpectedly failed on good project."
fi

BAD_PROJ="$TMP_FIXTURE_DIR/bad_proj"
cp -R "$GOOD_PROJ" "$BAD_PROJ"
cp core/schemas/fixtures/invalid_metrics_bad_stage.json "$BAD_PROJ/tickets/T100-good/metrics.json"
if bash scripts/verify.sh --mode project "$BAD_PROJ" >/dev/null 2>&1; then
  fail "--mode project self-test unexpectedly passed on invalid metrics.json."
else
  pass "--mode project self-test rejected invalid metrics.json as expected."
fi

BAD_REF_PROJ="$TMP_FIXTURE_DIR/bad_ref_proj"
cp -R "$GOOD_PROJ" "$BAD_REF_PROJ"
printf 'status: done\nmerge_sha: abc1234\nSee [missing](missing_file.md)\n' > "$BAD_REF_PROJ/tickets/T100-good/README.md"
if bash scripts/verify.sh --mode project "$BAD_REF_PROJ" >/dev/null 2>&1; then
  fail "--mode project self-test unexpectedly passed on broken README ref."
else
  pass "--mode project self-test rejected broken README ref as expected."
fi

rm -rf "$TMP_FIXTURE_DIR"
TMP_FIXTURE_DIR=""

echo "=== 10. Running setup-worktree integration tests ==="
if bash tests/setup_worktree_test.sh; then
  pass "setup_worktree_test.sh PASSED."
else
  fail "setup_worktree_test.sh FAILED."
fi

echo "=== Summary ==="
if [ "$ERRORS" -gt 0 ]; then
  printf 'Verify FAILED with %d error(s).\n' "$ERRORS" >&2
  exit 1
fi

printf 'Verify PASSED.\n'
exit 0
