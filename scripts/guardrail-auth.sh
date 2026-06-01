#!/usr/bin/env bash
# Pre-commit guardrail: scan for auth bypass patterns in PostDump
# Run manually or add to .husky/pre-commit

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m'

BYPASS_PATTERNS=(
  "placeholder.*token"
  "accessToken.*placeholder"
  "isConnected.*true.*placeholder"
  "/connect.*bypass"
  "auth/connect"
  "POST /connect"
  "router\.post\('/connect'"
  "dev.*[Bb]ypass.*[Oo][Aa]uth"
  "bypass.*[Oo][Aa]uth"
  "skip.*real.*[Oo][Aa]uth"
  "placeholder.*accessToken"
)

echo "🔒 PostDump Auth Guardrail — scanning for bypass patterns..."

VIOLATIONS=0

for pattern in "${BYPASS_PATTERNS[@]}"; do
  matches=$(grep -rn "$pattern" \
    backend/src/routes/auth.ts \
    src/ \
    --include="*.ts" --include="*.tsx" 2>/dev/null || true)
  if [ -n "$matches" ]; then
    echo -e "${RED}❌ VIOLATION:${NC} Pattern '$pattern' found:"
    echo "$matches"
    VIOLATIONS=$((VIOLATIONS + 1))
  fi
done

if [ $VIOLATIONS -gt 0 ]; then
  echo ""
  echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${RED}🚫 AUTH BYPASS DETECTED — COMMIT BLOCKED${NC}"
  echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo ""
  echo "PostDump CONSTITUTION.md §8: NO AUTH BYPASS — EVER."
  echo "Remove all bypass patterns and use real OAuth2 flows."
  echo ""
  exit 1
fi

echo -e "${GREEN}✅ Auth guardrail passed — no bypass patterns detected.${NC}"
exit 0
