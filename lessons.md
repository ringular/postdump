# Lessons Learned — PostDump

> Running log of pitfalls, discoveries, and decisions. Reference this before starting new work to avoid repeating mistakes.

## Format
- **Date** — What happened + Fix/Decision + Why it matters

---

## Setup & Architecture

### 2026-05-12 — NO AUTH BYPASS (Constitutional Rule)
- Dev-mode auth bypasses (`POST /connect` with `placeholder` tokens) were added to skip real OAuth. **This is banned.** Auth must use real OAuth2 flows with real credentials. Rule added to CONSTITUTION.md §8 and AGENTS.md §6.
- Any agent that adds a `/connect` bypass, `placeholder` token, or `isConnected: true` without a real token exchange is violating the project constitution.

### 2026-05-09 — Git timeout on large operations
- Terminal commands with git add -A + status can time out if node_modules isn't properly gitignored. Always verify gitignore is effective before git operations.
- Fix: Use targeted `git add` for specific files rather than `git add .` or `-A` on repos with large dependencies.

### 2026-05-09 — .gitignore for Expo
- node_modules/ must be in root .gitignore AND backend/.gitignore. Both have separate package managers.
- Expo generates app/ folder via create-expo-app — needs explicit cleanup in .gitignore if not used (we're using src/ instead).

### 2026-05-09 — ESLint flat config
- Expo uses legacy .eslintrc format by default. Modern ESM flat config (eslint.config.js) requires @expo/eslint-config to be imported as module, not extended via string.
- Use `export default [...]` not `module.exports = [...]`.

## Patterns & Conventions

### 2026-05-09 — Subagent review pattern
- User wants TDD + architect review before every merge. Build in chunks: write tests → implement → spawn architect subagent → review → fix → commit.
- Architect subagent should check: DRY violations, dead code, security risks (token leakage in logs/env), test coverage gaps, type safety.

### 2026-05-09 — Security rule: no secrets in logs
- NEVER console.log env vars, tokens, or secrets
- Redact sensitive data in any logs — use mask helper
- .env files must be checked against git before every commit
- CI gate: scan committed files for patterns like sk-, xoxp-, gho-, ghp-

### 2026-05-09 — Architect review findings (Chunk 1)
- **P1**: Import path `@/theme/useTheme` didn't match actual file (`@/theme` via barrel). 12 files affected. Fix: global replace to `@/theme`.
- **P1**: `app/_layout.tsx` conditionally rendered `<Stack.Screen>` — Expo Router requires all screens registered at mount. Fix: register all screens unconditionally, use `<Redirect>`.
- **P1**: `app/(tabs)/_layout.tsx` had `props.name` type error on tabBarButton. Fix: moved to per-screen `options.tabBarButton`.
- **P1**: `logger.ts` only masked strings. Fix: recursive `maskValue()` for objects/arrays/Errors + sensitive key redaction.
- **P2**: Expo starter remnants (`modal.tsx`, `(tabs)/index.tsx`, `(tabs)/explore.tsx`) deleted.
- **Lesson**: Always verify import paths match actual files. Run architect review before every chunk.

---
