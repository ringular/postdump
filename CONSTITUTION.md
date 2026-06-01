# PostDump — Project Constitution

> This document defines how AI coding agents should work with this repo. Read this FIRST before any AGENTS.md.

## Project Summary

PostDump is a mobile-first social media creation tool. Users dump raw ideas (voice notes, text, links, photos), and AI transforms them into polished, platform-specific posts for LinkedIn and X. A Tinder-like swipe UI handles review: right = post/schedule, left = reject, up = refine with free-text feedback.

## Core Principles

1. **Mobile-first, offline-resilient** — voice notes stored locally before upload; queue survives offline periods
2. **Platform awareness** — one input becomes multiple drafts, each respecting platform conventions (LinkedIn professional, X casual)
3. **Tone preservation** — user's voice is learned from past posts + questionnaire, applied per-platform
4. **Swipe UX** — all key interactions use the swipe gesture; minimize taps
5. **Solo creator focus** — no teams, no collaboration, single user per workspace

## Tech Stack Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Mobile framework | Expo (React Native) | Fast iteration, OTA updates, managed builds |
| Navigation | Expo Router | File-based routing, deep linking support |
| State management | Zustand + React Query | Simple global state + robust server state |
| Backend | Node.js + Express | Familiar, fast to build, good for API composition |
| Database | Supabase (PostgreSQL) | Auth included, Row Level Security, real-time ready |
| OAuth | Passport.js + custom adapters | LinkedIn + X OAuth2 flows |
| AI | OpenAI API (GPT-4o/Whisper) | Best voice-to-text + post generation quality |
| Scheduling | Bull Queue + Redis | Reliable job processing for scheduled posts |
| Storage | Supabase Storage | Voice notes and media uploads |

## Architecture Pattern

```
Mobile App (Expo)                    Backend (Express)
├── Presentation (screens/components)  ├── Routes (REST)
├── State (Zustand + React Query)      ├── Services (business logic)
├── Local storage (AsyncStorage)       ├── AI Service (OpenAI)
├── Secure storage (OAuth tokens)      ├── Scheduler (Bull + Redis)
└── File system (voice notes)          └── Storage (Supabase)
```

## AI Coding Agent Rules

1. **Read AGENTS.md before touching code** — it has conventions, patterns, and pitfall docs
2. **Run tests before committing** — never skip the test suite
3. **TypeScript strict mode** — no `any`, use proper types
4. **Follow existing patterns** — if a pattern exists, follow it. If it doesn't, propose it in a PR description
5. **Security first** — never commit secrets, always validate input
6. **Component size** — keep components focused (< 200 lines), extract primitives
7. **Documentation** — update docs when adding meaningful features or changing architecture
8. **🚫 NO AUTH BYPASS — EVER.** Never create dev-mode authentication bypasses, placeholder tokens, skip-auth flags, or `/connect` workarounds that circumvent real OAuth. Auth must use real OAuth2 flows with real API credentials. No exceptions for "development convenience." Any agent found adding bypass code has violated this project's constitution.

## Directory Structure

See AGENTS.md for detailed file layout. Key directories:
- `app/` — Expo Router entry points (keep minimal)
- `src/` — All application code
- `backend/` — API server
- `docs/` — Architecture decisions, API specs
- `tests/` — All test files

## Quality Gates

- ESLint must pass with zero errors
- TypeScript compilation must succeed with zero errors
- All tests must pass
- No `console.log` in production code
- No hardcoded API URLs or secrets
