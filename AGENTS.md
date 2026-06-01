# AGENTS.md - AI Coding Agent Instructions for PostDump

> This file is read by AI coding agents (Claude Code, Codex, Cursor, etc.) to understand how to work with this codebase. **Always read this file before making changes.**

## Project Overview

**PostDump** is an AI-driven social media content creation tool. Users dump ideas via voice notes, text, links, or photos → AI shapes them into platform-specific drafts (LinkedIn/X) → users review via a swipe UI (right = post/schedule, left = reject, up = refine).

**Stack:** React Native/Expo (mobile), Node.js/Express (backend), PostgreSQL/Supabase (DB), OpenAI API (LLM).

## Architecture Principles

1. **Local-first for user content**: Voice notes and drafts are stored locally first (AsyncStorage + file system) before syncing to backend. This prevents data loss on poor networks.
2. **Platform-specific drafts**: One input → multiple platform-specific outputs. LinkedIn and X have different tone, length, and formatting rules.
3. **Swipe-based UX**: The core interaction model. Keep UI responses <100ms for swipe gestures.
4. **Separation of concerns**: Mobile app is presentation + local state. Backend handles auth, AI processing, scheduling, and third-party API integrations.

## Folder Structure

```
postdump/
├── app/                          # Expo router entry points (keep minimal)
├── src/                          # Source code (primary working directory)
│   ├── api/                      # API layer
│   │   ├── hooks/                # React Query hooks for data fetching
│   │   ├── services/             # API service functions (fetch wrappers)
│   │   └── types/                # API response/request types
│   ├── components/               # Reusable UI components
│   │   ├── ui/                   # Primitive components (Button, Card, Input)
│   │   ├── dump/                 # Voice dump / input components
│   │   ├── feed/                 # Reply discovery feed components
│   │   ├── draft/                # Draft card / swipe components
│   │   └── auth/                 # Auth-related components
│   ├── navigation/               # Navigation configuration
│   ├── screens/                  # Screen-level components (compose from components)
│   │   ├── DumpTab/              # Voice/text dump screen
│   │   ├── DraftsTab/            # Swipe review screen
│   │   ├── SettingsScreen/       # Settings screen
│   │   └── AuthScreen/           # OAuth login screen
│   ├── store/                    # State management (Zustand)
│   │   └── slices/               # State slices
│   ├── types/                    # Global TypeScript types
│   ├── utils/                    # Utility functions (pure, testable)
│   ├── hooks/                    # Custom React hooks
│   ├── config/                   # App configuration
│   ├── constants/                # Constants and enums
│   ├── theme/                    # Design tokens, colors, typography
│   └── assets/                   # Static assets
├── backend/                      # Backend API (Node.js/Express)
│   └── src/
│       ├── routes/               # Express route handlers
│       ├── middleware/           # Auth, validation, error handling
│       ├── services/             # Business logic (AI, OAuth, scheduling)
│       ├── types/                # Backend TypeScript types
│       ├── utils/                # Utility functions
│       └── config/               # Backend configuration
├── docs/                         # Documentation
│   ├── architecture/             # Architecture decisions and diagrams
│   └── api/                      # API documentation
├── tests/                        # Test files
│   ├── unit/                     # Unit tests
│   ├── integration/              # Integration tests
│   └── e2e/                      # End-to-end tests (Detox)
├── scripts/                      # Development and CI scripts
└── AGENTS.md                     # This file
```

## Coding Conventions

### TypeScript
- **Strict mode enabled**. No `any` types — use `unknown` with type guards or proper interfaces.
- Components: function components with React.FC **is NOT used** — use plain function declarations.
- Props: define interfaces as `ComponentNameProps`, colocated with the component or in a `types.ts` file.
- API types: define in `src/api/types/` — never inline complex API response types.

### File Naming
- Components: `PascalCase.tsx` (e.g., `DraftCard.tsx`)
- Hooks: `useCamelCase.ts` (e.g., `useVoiceRecorder.ts`)
- Utils: `camelCase.ts` (e.g., `formatPost.ts`)
- Constants: `UPPER_CASE.ts` or `camelCase.ts`
- Tests: `ComponentName.test.tsx` colocated or in `tests/` mirroring structure.

### State Management
- **Zustand** for global state. One store per domain in `src/store/slices/`.
- React Query (`@tanstack/react-query`) for server state (API data, caching).
- **Never** put API response data in Zustand — that's React Query's job.
- Use Zustand for: user preferences, local drafts, UI state, audio recording state.

### API Layer
- All API calls go through `src/api/services/` — never `fetch()` directly in components.
- Use React Query hooks from `src/api/hooks/` in components.
- Error handling: standardized error responses from backend, surfaced via React Query's `onError`.

### Component Rules
- Keep components small. One responsibility per component.
- Extract UI primitives to `src/components/ui/`.
- Screen components compose from smaller components — screens should not contain inline styling logic.
- Use `StyleSheet.create()` for styles, not inline style objects.

### AI/LLM Interactions
- All AI prompts are defined in `src/config/prompts.ts` — never inline prompt strings in components.
- Prompt versioning: include a version field in prompt configs for tracking.
- Tone profiles are stored per-user, per-platform — apply at prompt construction time.

## Security Rules

1. **NEVER commit `.env` files**. Use `.env.example` only.
2. **NEVER log tokens, API keys, or user PII**. Use a logging utility that redacts sensitive fields.
3. **OAuth tokens are encrypted** at rest using `expo-secure-store` — never in AsyncStorage.
4. **Voice notes**: stored locally first (file system), then uploaded to backend over HTTPS. Local files are cleared after successful upload (configurable).
5. **Input validation**: validate all user input at the boundary (API layer) and before AI processing.
6. **🚫 NO AUTH BYPASS**: Never create dev-mode authentication bypasses. No `/connect` endpoints that skip OAuth. No `placeholder` tokens. No `isConnected: true` without a real token exchange. Auth must go through real OAuth2 flows. Violating this rule is a project-level offense.

## Testing

- **Unit tests**: Jest + React Native Testing Library. Test hooks, utils, and component rendering.
- **Integration tests**: Test API service functions with mocked responses.
- **E2E tests**: Detox for critical user flows (record voice → review draft → schedule post).
- **Before committing**: run `npm test` and `npm run lint`.

## Git Workflow

- **Branch naming**: `feature/description`, `fix/description`, `chore/description`
- **Commit messages**: Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`)
- **PR requirements**: All PRs need a description, screenshots/GIFs for UI changes, and test coverage for new logic.

## Common Pitfalls

- ❌ Don't put business logic in components — extract to hooks or services.
- ❌ Don't use `useState` for data that comes from the API — use React Query.
- ❌ Don't skip error boundaries — every screen needs an error fallback.
- ❌ Don't hardcode API URLs — use `src/config/env.ts`.
- ❌ Don't commit node_modules, .env, or build artifacts.
- ❌ Don't use `console.log` in production code — use a proper logger.

## When You're Unsure

1. Check if there's an existing pattern in the codebase — follow it.
2. If adding a new pattern, document the decision in `docs/architecture/ADR-NNNN-name.md`.
3. When in doubt, prefer simplicity over cleverness.
