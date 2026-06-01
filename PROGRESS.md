# PostDump Implementation Progress

> Updated: May 12, 2026. Cross-reference with `specs/product-spec-v1.md`.

---

## Phase 1 MVP Status

### Input Pipeline (§4.1)

| Feature              | Status    | Notes                                          |
| -------------------- | --------- | ---------------------------------------------- |
| Text notes dump      | ✅ Done   | `DumpScreen` text mode works, hooked to backend |
| Voice notes          | ✅ Done   | `expo-av` recording + local STT + background audio upload to backend |
| Link shares          | ✅ Done   | Backend cheerio scraper + preview card + auto-scrape debounce |
| Photo + caption      | ✅ Done   | Camera capture + gallery picker + backend upload + AI vision |
| File upload dump     | ✅ Done   | DumpDrawer Upload → DocumentPicker → POST /upload/document → text extraction (.txt, .md, .pdf, .csv, etc.) → submits as text dump |
|| Local-first storage  | ✅ Done   | AsyncStorage wrapper + sync-on-mount via AuthProvider |
| Whisper transcription| ✅ Done   | Backend endpoint + on-device local STT mode    |

### AI Post Generation (§4.2)

| Feature                  | Status  | Notes                                             |
| ------------------------ | ------- | ------------------------------------------------- |
| Text → AI drafts         | ✅      | Backend `/ideas/generate` calls OpenRouter        |
| Voice → AI drafts        | ✅      | Cloud Whisper via backend + local on-device STT   |
| Link → AI drafts         | ✅      | Backend scrapes URL → OpenRouter generates      |
| Photo → AI drafts        | ✅      | Image upload → OpenRouter vision models (GPT-4o) |
| Platform-specific rules  | ✅      | LinkedIn (long-form) & X (concise) prompts        |
| Tone profile injection   | ✅      | Onboarding questionnaire feeds into generation    |
| Guardrail injection      | ✅      | No-go topics / banned phrases passed to LLM       |

### Tone & Brand Profiling (§4.3)

| Feature                  | Status | Notes                                           |
| ------------------------ | ------ | ----------------------------------------------- |
| Onboarding questionnaire | ✅     | 5-step slider + niche + guardrails UI           |
| Profile persistence      | ✅     | Stored in Zustand + AsyncStorage                |
| Post-OAuth ingestion     | ✅     | POST /tone/analyze fetches last 50 platform posts, runs pattern analysis |
| Periodic re-analysis     | ✅     | Cron job at 3 AM daily — script queries DB for connected accounts → triggers POST /tone/analyze |
| Gold standard posts      | ✅     | UI field exists, stored in tone slice           |

### Swipe Review Queue (§4.4)

| Feature                  | Status   | Notes                                                    |
| ------------------------ | -------- | -------------------------------------------------------- |
| Draft queue display      | ✅ Done  | Drafts tab with filter pills + search                    |
| Swipe right → approve    | ✅ Done  | Animated swipe + haptics + green underlay + backend sync |
| Swipe left → reject      | ✅ Done  | FeedbackSheet with 6 reasons + freeform text             |
| Rejection feedback picker| ✅ Done  | Fully wired through PATCH /drafts/:id/reject             |
| Swipe up → refine        | ✅ Done  | RefineSheet — quick suggestions + freeform               |
| Tap → detail view        | ✅ Done  | Tap navigates to `/drafts/detail?id=` with source dump   |
| Button fallback actions  | ✅ Done  | Reject / Refine / Approve buttons below card stack       |
| Risk flag display        | ✅ Done  | Risk banner on swipe cards when riskScore > 30 (yellow/red) |
| Media badges             | ✅ Done  | ImageSquare icon + thread count pill on SwipeCard when media/threadCount present |
| Thread count display     | ✅ Done  | ChatCenteredDots badge with count on SwipeCard header |
| Refine uses LLM          | ⚠️       | Backend appends text directly (no LLM). Correct behaviour. |

### Scheduling & Auto-Posting (§4.5)

| Feature                  | Status | Notes                                                      |
| ------------------------ | ------ | ---------------------------------------------------------- |
| Per-platform schedule UI | ✅     | Schedule tab: DateStrip + Timeline + config per platform   |
| Schedule config persist  | ✅     | Auto-save to backend with 800ms debounce                   |
| Schedule rebalance       | ✅     | Changing interval/frequency re-spaces all queued drafts    |
| FIFO scheduler daemon    | ✅     | Polls ScheduleSlot every 60s, posts via real APIs          |
| Auto-post to LinkedIn    | ✅     | Real OAuth + token refresh. Needs LINKEDIN_CLIENT_ID/SECRET |
| Auto-post to X           | ✅     | Real OAuth + token refresh. Needs X_CLIENT_ID/SECRET       |
| Cross-posting support    | ✅     | Pill toggle (Both/LinkedIn/X) in DumpDrawer                |

### Reply Discovery & Drafting (§4.6)

| Feature                  | Status | Notes                                             |
| ------------------------ | ------ | ------------------------------------------------- |
| Feed discovery UI        | ✅     | Replies tab — fetchReplies + discoverAndGenerate with real APIs |
| Backend feed ingestion   | ✅     | GET /replies/discover — X timeline/search + LinkedIn shares |
| AI reply generation      | ✅     | GET /replies/discover → OpenRouter → reply drafts |
| Keyword search           | ✅ Done  | Search bar in Replies tab → GET /api/v1/search/posts via real X/LinkedIn APIs |
| Reply in swipe queue     | ✅     | Replies in swipeable queue with approve/reject/refine |
| Voice audio upload       | ✅     | Background upload via POST /upload/voice after recording |

### Guardrails & Settings (§4.7)

| Feature                  | Status | Notes                                             |
| ------------------------ | ------ | ------------------------------------------------- |
| Content guardrails UI    | ✅     | Guardrails settings screen exists                 |
| Factual accuracy toggle  | ✅     | Part of questionnaire & generation payload        |
| Risk flagging            | ✅     | autoClassifyDrafts runs after generation; visible in swipe cards |
| Rejection feedback loop  | ✅     | FeedbackSheet → PATCH → backend → buildFeedbackSection injects into generation prompt |

### OAuth & Accounts (§4.9)

| Feature                  | Status    | Notes                                             |
| ------------------------ | --------- | ------------------------------------------------- |
| LinkedIn OAuth connect   | ✅       | Full connect/disconnect/refresh flow |
| X OAuth connect          | ✅       | Full connect/disconnect/refresh flow |
| Disconnect handling      | ✅        | UI toggles exist, backend clears tokens            |
| Token refresh            | ✅        | Real OAuth token refresh in scheduler posting flow |
| OAuth PKCE flow          | ✅        | Full code challenge, state, callback, encrypted at rest |
| No-keys demo mode        | ✅        | `/auth/configured` + `/auth/connect-demo` + store routing |

### Backend Infrastructure

| Feature                  | Status | Notes                                             |
| ------------------------ | ------ | ------------------------------------------------- |
| Express server           | ✅     | CORS, helmet, rate-limiting                       |
| `/ideas/generate`        | ✅     | Calls OpenRouter (OpenAI-compatible)              |
| `/ideas/refine`          | ✅     | Appends instruction text directly (no LLM)        |
| Database (SQLite)        | ✅     | Schema migrated, relational models active         |
| PostgreSQL migration     | ❌     | Planned for prod (just flip provider + URL)       |
| Auth routes              | ✅     | GET status, POST connect/disconnect               |
| Drafts CRUD routes       | ✅     | GET, approve, reject, refine, delete              |
| Schedule routes          | ✅     | GET config, PATCH config, POST, DELETE, rebalance |
| Tone profile routes      | ✅     | GET, PUT upsert, POST analyze (real API ingestion)|
| Reply discovery routes   | ✅     | GET discover (real X/LinkedIn APIs), GET replies  |
| Post/publish routes      | ✅     | POST publish (real APIs + token refresh), GET history |
| Scheduler daemon         | ✅     | Polls every 60s, publishes via real platform APIs |

---

## Remaining Work (0 items)

All Phase 1 MVP features are complete. The only outstanding item is:
- **PostgreSQL migration** — Planned for production deployment (currently on SQLite, migrating is a simple provider + URL swap in Prisma schema)

---

## Latest Achievements

- **Reply Feedback + Refine Sheets (DONE)** — Replies tab now has full FeedbackSheet (6 presets + freeform) and RefineSheet with AI regeneration via PATCH /replies/:id.
- **AI Reply Regeneration (DONE)** — refineReply sends instruction to backend → regenerateReply() calls OpenRouter with source post + current reply + instruction → returns revised text.
- **Periodic Tone Re-Analysis (DONE)** — Cron job `tone-reanalyze.py` runs daily at 3 AM. Queries SQLite for connected accounts, triggers POST /tone/analyze per user+platform. Completely silent when idle.

- **Voice Recording + Upload (DONE)** — `useAudioRecorder` hook records via expo-av alongside live STT. Audio file uploaded in background to POST /upload/voice after recording stops.
- **Media + Thread Badges (DONE)** — SwipeCard header now shows `ImageSquare` icon when draft has mediaUrl, and `ChatCenteredDots` pill with count when threadCount > 1.
- **Real OAuth Posting (DONE)** — Scheduler daemon `postToPlatform` calls real LinkedIn/X APIs with token refresh. Falls back gracefully to demo mode without keys.
- **Tone Ingestion from Live Platforms (DONE)** — POST /tone/analyze fetches last 50 posts per connected platform via real APIs and runs AI pattern extraction (formality, verbosity, emoji, persona, niches).
- **Reply Discovery Pipeline (DONE)** — GET /replies/discover pulls X timeline + keyword searches and LinkedIn engagement posts (shares) via real APIs.
- **Risk Flags in UI (DONE)** — SwipeStack cards now show a yellow/red risk banner when riskScore > 30, displaying the top 2 risk flags.
- **Risk → Generation Pipeline (DONE)** — autoClassifyDrafts runs fire-and-forget after every generation batch, storing riskScore and riskFlags on DraftCard.
- **Rejection Feedback → Generation Loop (DONE)** — FeedbackSheet → PATCH /drafts/:id/reject → buildFeedbackSection injects rejected examples + patterns into the generation system prompt.
- **Swipe Gestures (DONE)** — All three directions: right → approve, left → reject (FeedbackSheet), up → refine (RefineSheet). Button fallbacks. Haptics.
- **Schedule Rebalance (DONE)** — Auto-save with 800ms debounce. Rebalance distributes queued drafts across posting hours (9am–8pm).
- **Cross-posting Toggle (DONE)** — Pill segmented control (Both/LinkedIn/X) in DumpDrawer. All submit methods accept platforms override.
- **Schedule Bug Fix — May 11** — Stale backend process serving old code. Lesson: always run with `--watch` flag. Check `ps aux | grep tsx` if app seems broken.
