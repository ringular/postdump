# Implementation Plan — PostDump v1

## Plan Date: 2026-05-09

### Approach
- Build in small, testable chunks
- TDD: write tests first, then implementation
- Each chunk: implement → spawn architect subagent review → fix issues → commit
- Reference lessons.md before starting new work
- NEVER log or commit secrets

---

## Chunk 1: Foundation (Theme + Types + Navigation Skeleton)

### Scope
- Define theme tokens (colours, typography, spacing)
- Set up core types from UI/UX spec
- Navigation skeleton (OnboardingStack + TabNavigator placeholder)
- Zustand user slice (isAuthenticated, onboardingComplete, connectedAccounts)
- Basic test setup

### Files to Create
- `src/theme/tokens.ts` — colour palette, typography scale, spacing constants
- `src/navigation/RootNavigator.tsx` — stack + tab navigator shell
- `src/store/userSlice.ts` — user state with Zustand
- `src/store/index.ts` — store provider setup
- `app/_layout.tsx` — Expo Router root layout
- `src/components/ui/Button.tsx` + `LoadingScreen.tsx` — minimal primitives
- Tests in `__tests__/` alongside each module

### Acceptance Criteria
- App renders with theme applied
- Navigation structure compiles without errors
- User slice stores/retrieves onboarding state
- Tests pass for theme tokens, user slice, navigation

---

## Chunk 2: Welcome Screen

### Scope
- WelcomeScreen with brand, tagline, feature bullets
- AsyncStorage integration (persist onboarding state)
- Navigation to ToneQuestionnaire on "Get Started"

### Files
- `src/screens/WelcomeScreen.tsx`
- `src/screens/__tests__/WelcomeScreen.test.tsx`
- `app/(onboarding)/welcome.tsx`

### Acceptance Criteria
- Screen renders matching wireframe
- "Get Started" navigates to questionnaire
- AsyncStorage writes are tested (mocked)

---

## Chunk 3: Tone Questionnaire (Mandatory)

### Scope
- Multi-step wizard (5 steps: writing style, niche, guardrails, gold posts, platforms)
- Zod validation for each step
- Zustand tone slice
- Progress indicator
- Form state management

### Files
- `src/screens/ToneQuestionnaireScreen.tsx`
- `src/store/toneSlice.ts`
- `src/components/questionnaire/StepIndicator.tsx`
- `src/components/questionnaire/StyleSlider.tsx`
- `src/components/questionnaire/TopicSelector.tsx`
- `app/(onboarding)/questionnaire.tsx`
- Tests for each step component

### Acceptance Criteria
- All 5 steps render and validate
- Can navigate forward/back between steps
- Steps 1-3 + 5 required, step 4 optional
- State persists across app restarts
- Zod schemas tested independently

---

## Chunk 4: Connect Accounts + Profile Analysis

### Scope
- OAuth connection flows for LinkedIn and X
- ProfileAnalysisScreen with polling
- Zustand connected accounts state
- Deep link handling for OAuth callbacks

### Files
- `src/screens/ConnectAccountsScreen.tsx`
- `src/screens/ProfileAnalysisScreen.tsx`
- `src/services/auth.ts` — OAuth URL generation, polling logic
- `app/(onboarding)/connect.tsx`
- `app/(onboarding)/analysis.tsx`
- Tests for auth service (mocked)

### Acceptance Criteria
- OAuth buttons open browser correctly (mocked)
- Polling stops on success or timeout (60s)
- At least one account required to proceed
- Loading states match wireframe

---

## Chunk 5: Dump Tab (Voice Recording + Text/Link/Photo Input)

### Scope
- RecordButton with expo-av
- WaveformVisualizer
- TextInput, LinkInput, PhotoCapture
- Dump submission to backend (mock first)
- dumpSlice with local-first queue

### Files
- `src/screens/DumpScreen.tsx`
- `src/components/dump/RecordButton.tsx`
- `src/components/dump/WaveformVisualizer.tsx`
- `src/components/dump/TextInput.tsx`
- `src/components/dump/LinkInput.tsx`
- `src/components/dump/PhotoCapture.tsx`
- `src/store/dumpSlice.ts`
- `src/services/dumpService.ts`
- `app/(tabs)/dump.tsx`
- Tests for recording lifecycle, input forms

### Acceptance Criteria
- Voice recording works (pause/resume/stop)
- 10-minute max duration enforced
- Text, link, photo modes work
- Offline: saves locally, queues upload
- Processing state shows transcription progress

---

## Chunk 6: Drafts Tab (Swipe Review Queue)

### Scope
- DraftCard with react-native-gesture-handler swipe
- DraftCardStack managing card pile
- Swipe gestures: right (approve), left (reject), up (refine)
- FeedbackSheet, RefineSheet
- Draft detail screen
- Platform filter (All/LinkedIn/X)
- Empty state

### Files
- `src/screens/DraftsScreen.tsx`
- `src/screens/DraftDetailScreen.tsx`
- `src/components/draft/DraftCard.tsx`
- `src/components/draft/DraftCardStack.tsx`
- `src/components/draft/FeedbackSheet.tsx`
- `src/components/draft/RefineSheet.tsx`
- `src/components/draft/PlatformSwitcher.tsx`
- `src/store/draftSlice.ts`
- `app/(tabs)/drafts.tsx`
- `app/(tabs)/drafts/[id].tsx`
- Tests for swipe logic, feedback flow, state transitions

### Acceptance Criteria
- Swipe right left up all work with animations
- Feedback sheet captures reason
- Refine sheet accepts free text + quick suggestions
- Platform filter works
- Card removal animations smooth
- Haptic feedback on each swipe

---

## Chunk 7: Feed Tab (Reply Discovery)

### Scope
- ReplyCard with original post + reply preview
- ReplyCardStack (same swipe pattern as DraftCardStack)
- Empty states for no accounts / no replies
- Platform filter

### Files
- `src/screens/FeedScreen.tsx`
- `src/components/feed/ReplyCard.tsx`
- `src/components/feed/ReplyCardStack.tsx`
- `src/components/feed/SourcePostPreview.tsx`
- `app/(tabs)/feed.tsx`
- Tests for reply card rendering, swipe actions

### Acceptance Criteria
- Same swipe interactions as DraftsTab
- Original post shown above reply
- Empty states render correctly

---

## Chunk 8: Settings Screens

### Scope
- SettingsScreen (menu)
- ScheduleScreen (per-platform calendar)
- ToneProfileScreen (view/edit)
- GuardrailsScreen (content boundaries)
- ConnectedAccountsScreen (OAuth management)

### Files
- `src/screens/SettingsScreen.tsx`
- `src/screens/ScheduleScreen.tsx`
- `src/screens/ToneProfileScreen.tsx`
- `src/screens/GuardrailsScreen.tsx`
- `src/screens/ConnectedAccountsScreen.tsx`
- `src/store/scheduleSlice.ts`
- `app/(tabs)/settings.tsx`
- `app/settings/schedule.tsx` (etc.)
- Tests for schedule config, guardrail toggles

### Acceptance Criteria
- All screens render and save settings
- Schedule config persists per platform
- Tone profile can be re-analyzed
- Guardrail toggles work
- Connected accounts show correct state

---

### After All Chunks
- Full architect review of entire app
- Security audit (env vars, token storage, API calls)
- Performance audit (re-renders, bundle size)
- E2E smoke test of full onboarding → dump → swipe flow
