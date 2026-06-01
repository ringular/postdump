# PostDump — UI/UX Specification

> Defines all screens, user flows, component hierarchy, and state requirements for Phase 1 mobile app. This document drives both frontend implementation and backend API contract.

## Navigation Structure

**Root:** Stack Navigator

```
RootStack
├── OnboardingStack (shown only on first launch)
│   ├── WelcomeScreen
│   ├── ToneQuestionnaireScreen (mandatory)
│   ├── ConnectAccountsScreen (OAuth: LinkedIn + X)
│   └── ProfileAnalysisScreen (loading state while past posts are analyzed)
│
└── TabNavigator (4 tabs — bottom tab bar)
    ├── FeedTab (stack)
    │   ├── FeedScreen (discover posts + reply drafts)
    │   └── ReplyDetailScreen (expanded view of a reply)
    │
    ├── DraftsTab (stack)
    │   ├── DraftsScreen (swipe review queue)
    │   └── DraftDetailScreen (expanded tap-to-view + inline edit)
    │
    ├── DumpTab (stack) — CENTER TAB, PROMINENT
    │   └── DumpScreen (capture: voice/text/link/photo)
    │
    └── SettingsTab (stack)
        ├── SettingsScreen (settings menu)
        ├── ScheduleScreen (posting schedule)
        ├── ToneProfileScreen (tone/brand settings)
        ├── GuardrailsScreen (content boundaries)
        └── ConnectedAccountsScreen (OAuth status)
```

## Tab Priority Design

The tabs are ordered to prioritize the core loop:

```
[Feed] [Drafts] [  ⏺ DUMP  ] [Settings]
```

- **Dump tab** is center and visually prominent (larger icon, different color)
- **Drafts tab** is second from center (frequent access for reviewing)
- **Feed tab** is first (discovery is secondary)
- **Settings tab** is last (infrequent access)

---

## Screen Specifications

### 1. Onboarding Flow

#### 1.1 WelcomeScreen
```
PURPOSE: Introduce the app, get consent, start onboarding

LAYOUT:
┌─────────────────────────┐
│   [App Logo/Brand]      │
│                         │
│  "Capture in seconds.   │
│   Publish with a swipe." │
│                         │
│  • Dump ideas as voice  │
│  • AI writes your posts │
│  • Swipe to publish     │
│  • Stay in your voice   │
│                         │
│  [Get Started]          │
└─────────────────────────┘

STATE: Welcome only, no API calls
ACTION: Navigate to ToneQuestionnaireScreen
```

#### 1.2 ToneQuestionnaireScreen (MANDATORY)
```
PURPOSE: Collect tone, brand voice, and niche data before any drafts are generated

LAYOUT: Multi-step wizard (step indicator at top)

Step 1 — Writing Style
  "How would you describe your writing style?"
  [Casual ← → Formal]          (slider)
  [Story-driven ← → Data-driven] (slider)
  [Provocative ← → Safe]       (slider)
  [Humorous ← → Serious]       (slider)

Step 2 — Niche & Topics
  "What topics do you write about?"
  Multi-select tags (scrollable grid):
  [Tech] [AI/ML] [Startups] [Design] [Marketing]
  [Finance] [Health] [Career] [Personal Growth] +
  Custom tag input: "Add your own..."

Step 3 — Guardrails
  "Any topics or words you want to avoid?"
  Free text input (placeholder: "e.g., politics, cryptocurrency, profanity...")
  Toggle: "Factual accuracy mode" — AI won't introduce claims not in your input

Step 4 — Gold Standard Posts
  "Paste 3-5 posts you're proud of"
  Text area × 5 (optional, can skip)
  [Skip for now]

Step 5 — Target Platforms
  "Where do you want to post?"
  [LinkedIn] toggle
  [X / Twitter] toggle
  At least one must be selected

ACTION: Submit questionnaire → Create user profile → Navigate to ConnectAccountsScreen
VALIDATION: Must complete Steps 1-3 and Step 5. Step 4 is optional.
```

#### 1.3 ConnectAccountsScreen
```
PURPOSE: OAuth connection to LinkedIn and/or X

LAYOUT:
┌─────────────────────────┐
│  Connect your accounts  │
│                         │
│  [Connect LinkedIn]     │
│  → Opens browser for    │
│    OAuth consent flow   │
│                         │
│  [Connect X / Twitter]  │
│  → Opens browser for    │
│    OAuth consent flow   │
│                         │
│  At least one must be   │
│  connected to continue  │
│                         │
│  [Continue] (disabled   │
│   until ≥1 connected)   │
└─────────────────────────┘

STATE: Polling for OAuth completion
ACTIONS:
- On connect button tap → open auth URL in browser
- Browser redirects → app captures deep link → marks account connected
- Both connected OR one connected → Continue enabled
- Connect → Navigate to ProfileAnalysisScreen

ERROR STATES:
- OAuth timeout after 60s: "Connection took too long. Try again."
- OAuth denied: "Connection denied. Please allow access to continue."
- Network error: "Couldn't reach the server. Check your connection."
```

#### 1.4 ProfileAnalysisScreen
```
PURPOSE: Show loading while backend analyzes past posts and builds tone profile

LAYOUT:
┌─────────────────────────┐
│  [Animated spinner]     │
│                         │
│  "Analyzing your posts  │
│   to learn your voice"  │
│                         │
│  [Progress indicator]   │
│  Step indicators:       │
│  ✓ Fetching posts...    │
│  ✓ Analyzing patterns... │
│  ⟳ Building profile...  │
│                         │
│  This takes about 30s   │
└─────────────────────────┘

BEHAVIOR:
- Shows after questionnaire + OAuth submit
- Polls GET /tone-profile every 2s until status = 'complete' or timeout (60s)
- On timeout with no profile → use questionnaire-only profile, proceed anyway
- On success → Navigate to TabNavigator (main app)
```

---

### 2. DumpTab — The Core Input

#### 2.1 DumpScreen
```
PURPOSE: Capture raw ideas with minimal friction — 1 tap to start recording

LAYOUT:
┌─────────────────────────┐
│  [Header] "What's on    │
│  your mind?"            │
├─────────────────────────┤
│                         │
│                         │
│      [ 🎤 REC ]         │  ← Large circular button, center
│      (30:00)            │  ← Shows current recording duration
│                         │
│    [Waveform visual]    │  ← Animated waveform during recording
│                         │
│    [⏸ Pause] [⏹ Stop]  │  ← Control buttons (shown during recording)
│                         │
├─────────────────────────┤
│                         │
│  Quick input options:   │
│  [📝 Text] [🔗 Link]    │
│  [📷 Photo]             │
│                         │
└─────────────────────────┘

STATES:
├── IDLE (default)
│   └── Large mic button, "Tap to record"
├── RECORDING
│   ├── Animated waveform
│   ├── Timer (MM:SS format)
│   ├── Pause/Stop buttons
│   └── Max 10 minutes per note
├── PAUSED
│   └── Resume/Stop buttons, waveform frozen
├── PROCESSING (after stop)
│   ├── "Transcribing..." with spinner
│   ├── Transcription preview appears inline
│   └── "Generating drafts..." progress
└── SUCCESS (after AI completes)
    ├── "2 drafts ready ✓"
    ├── [View Drafts] button → navigates to DraftsTab
    ├── [Dump Another] stays on screen
    └── Auto-navigates to DraftsTab after 3s idle

TEXT INPUT MODE:
┌─────────────────────────┐
│  [← Back to voice]      │
│  "Type your idea..."    │
│  ┌─────────────────┐    │
│  │                 │    │
│  │ (multiline text │    │
│  │  input, 5+      │    │
│  │  lines visible) │    │
│  │                 │    │
│  └─────────────────┘    │
│                         │
│  [Submit Idea]          │
└─────────────────────────┘

LINK INPUT MODE:
┌─────────────────────────┐
│  [← Back to voice]      │
│  "Share a link..."      │
│  ┌─────────────────┐    │
│  │ https://         │    │
│  └─────────────────┘    │
│                         │
│  "Your reaction"        │
│  (optional voice or     │
│   text about the link)  │
│                         │
│  [Submit Idea]          │
└─────────────────────────┘

PHOTO INPUT MODE:
┌─────────────────────────┐
│  [← Back to voice]      │
│  [Camera viewfinder]    │
│  or                     │
│  [Choose from gallery]  │
│                         │
│  "Add a caption"        │
│  (voice or text)        │
│                         │
│  [Submit Idea]          │
└─────────────────────────┘

ERROR STATES:
- No microphone permission: "Please allow microphone access in Settings"
  → Deep link to system settings
- No network: "No internet. Voice note saved locally, will upload when connected."
  → Stores locally, queues upload
- Transcription timeout (>30s): "Taking longer than expected. We'll notify when ready."
  → Still saves the idea, polls for completion in background

API CONTRACT (what backend must provide):
POST /api/v1/dumps/multipart    — Upload voice file + metadata
POST /api/v1/dumps/text         — Submit text idea
POST /api/v1/dumps/link         — Submit link + optional reaction
POST /api/v1/dumps/photo        — Upload photo + caption
GET  /api/v1/dumps/:id/status   — Poll processing status
WS  /api/v1/dumps/:id/stream    — Real-time status updates (Phase 2)
```

---

### 3. DraftsTab — The Swipe Review Queue

#### 3.1 DraftsScreen
```
PURPOSE: Review and approve drafts via Tinder-like swipe interface

LAYOUT:
┌─────────────────────────┐
│  [Draft Queue] (12)     │  ← Header with draft count
├─────────────────────────┤
│                         │
│  ┌─────────────────┐    │
│  │                 │    │
│  │   DRAFT CARD    │    │
│  │                 │    │
│  │  [Platform tag] │    │  ← LinkedIn (blue) or X (dark)
│  │                 │    │
│  │  "Hook line..." │    │  ← First ~3 lines of draft
│  │  "More text..." │    │
│  │  "And more..."  │    │
│  │                 │    │
│  │  🔗 + media      │    │  ← Shows media placeholder if attached
│  │  🧵 Thread (3)   │    │  ← If multi-part (X threads)
│  │                 │    │
│  └─────────────────┘    │
│     (swipeable card)    │
│                         │
│  [←] [✓ Queue] [✕]     │  ← Bottom action buttons
│                         │
│  Platform switcher:     │
│  [All] [LinkedIn] [X]  │ ← Filter by platform
│                         │
└─────────────────────────┘

SWIPE INTERACTIONS:
┌───────────────────────────────────────────────┐
│ Swipe RIGHT → Approve → Add to posting queue │
│ Swipe LEFT  → Reject → Quick feedback sheet   │
│ Swipe UP    → Refine → Free-text refinement   │
│ TAP         → Expand → Full draft preview     │
└───────────────────────────────────────────────┘

SWIPE RIGHT (Approve):
- Card animates off-screen right with green check overlay
- "Added to queue" snackbar (auto-dismiss after 2s)
- Card removed from stack, next card slides in
- Platform-specific scheduling: drafts are added to the
  user's configured schedule for that platform

SWIPE LEFT (Reject) — Quick Feedback Sheet:
┌─────────────────────────┐
│  "Why didn't you like   │
│   this draft?"          │
│                         │
│  [Wrong tone]           │
│  [Too long]             │
│  [Off-topic]            │
│  [Generic]              │
│  [Inaccurate]           │
│  [Other...]             │
│                         │
│  [Skip feedback] [Send] │
└─────────────────────────┘

- Tapping a reason highlights it (single select)
- "Other..." opens free text input
- Feedback POST → PATCH /api/v1/drafts/:id/feedback
- Card animates off-screen left with red X overlay
- Next card slides in immediately

SWIPE UP (Refine):
┌─────────────────────────┐
│  "How should we refine  │
│   this draft?"          │
│                         │
│  ┌─────────────────┐    │
│  │ "Make it more..." │  │
│  └─────────────────┘    │
│                         │
│  Quick suggestions:     │
│  [Punchier] [Shorter]   │
│  [More data] [Hook]     │
│  [Add CTA]              │
│                         │
│  [Refine] [Cancel]      │
└─────────────────────────┘

- Tapping quick suggestion appends to input
- On submit → card shows "Refining..." with spinner
- Draft replaced in-place when new version arrives
- Revision count badge increments

CARD STATES:
- NEW: Blue dot indicator, never seen before
- REFINING: Spinning indicator on card
- SCHEDULED: Checkmark + scheduled date/time shown on card
- REJECTED: Card removed from view immediately

EMPTY STATE:
┌─────────────────────────┐
│  [Empty state graphic]  │
│  "No drafts to review"  │
│  "Tap the + button to   │
│   dump a new idea"      │
│                         │
│  [Dump New Idea]        │
└─────────────────────────┘

API CONTRACT:
GET  /api/v1/drafts?platform=all&status=draft&page=1
PATCH /api/v1/drafts/:id (action: approve|reject|refine)
POST /api/v1/drafts/:id/refine  — Submit refinement instruction
GET  /api/v1/drafts/queue       — Get posting queue status
```

#### 3.2 DraftDetailScreen
```
PURPOSE: Full draft preview with platform-specific rendering and inline editing

LAYOUT:
┌─────────────────────────┐
│  [← Back] [✏️ Edit]     │
├─────────────────────────┤
│  [LinkedIn] tag (blue)  │
│  Scheduled: Tomorrow 9am│
├─────────────────────────┤
│                         │
│  Full draft text        │
│  rendered with line     │
│  breaks and formatting  │
│                         │
│  "Here's what I learned │
│   about building in     │
│   public..."            │
│                         │
│  — End of draft —       │
│                         │
├─────────────────────────┤
│  🧵 Thread (3 parts)    │
│  [← Thread nav →]       │
│                         │
│  🔗 [Add Media] Phase 1 │
│                         │
│  Characters: 1,247/3000 │
├─────────────────────────┤
│  [Approve] [Refine]     │
│  [Reject]               │
└─────────────────────────┘

EDIT MODE:
- Tap ✏️ → full-text becomes editable
- Character count updates live
- "Save" button replaces edit icon
- Save → updates draft in local store + queues backend sync
```

---

### 4. FeedTab — Reply Discovery

#### 4.1 FeedScreen
```
PURPOSE: Discover relevant posts and review AI-drafted replies

LAYOUT:
┌─────────────────────────┐
│  [Reply Queue] (8)      │
├─────────────────────────┤
│                         │
│  ┌─────────────────┐    │
│  │ Original Post    │    │
│  │ ──────────────── │    │
│  │ "Just shipped..." │   │
│  │ — @somecreator   │    │
│  │ [LinkedIn icon]  │    │
│  └─────────────────┘    │
│       ↓                 │
│  ┌─────────────────┐    │
│  │ Your Reply      │    │
│  │ "This resonates  │   │
│  │  because..."     │    │
│  │                 │    │
│  │ [Swipe to act]  │    │
│  └─────────────────┘    │
│                         │
│  ┌─────────────────┐    │
│  │ Next reply card  │    │  ← Partially visible (stack)
│  │ (peek)          │    │
│  └─────────────────┘    │
│                         │
│  [All] [LinkedIn] [X]   │
└─────────────────────────┘

SWIPE INTERACTIONS (same as DraftsTab):
- Right → Approve reply, queue for posting
- Left → Reject reply, optional quick feedback
- Up → Refine reply with free-text
- Tap → Expand to see full original post + reply

EMPTY STATES:
1. No accounts connected: "Connect LinkedIn or X to discover posts to reply to"
2. No replies found: "No relevant posts found right now. Check back later."
3. Loading: "Finding relevant posts to engage with..."

API CONTRACT:
GET /api/v1/replies/discover?page=1&platform=all
PATCH /api/v1/replies/:id (action: approve|reject|refine)
POST /api/v1/replies/:id/refine
```

---

### 5. SettingsTab

#### 5.1 SettingsScreen
```
PURPOSE: Central settings hub

LAYOUT:
┌─────────────────────────┐
│  Settings               │
├─────────────────────────┤
│  ⏰ Posting Schedule    │
│  🎭 Tone & Brand Voice  │
│  🛡️ Guardrails         │
│  🔗 Connected Accounts  │
│  🏷️ Niche Tags         │
│  🔔 Notifications       │
│  📊 My Stats            │ (Phase 2)
│  📤 Export My Data      │
│  ❓ Help & Support      │
│  ℹ️ About PostDump      │
└─────────────────────────┘

Each row → navigates to detail screen
```

#### 5.2 ScheduleScreen
```
PURPOSE: Configure when posts get published per platform

LAYOUT:
┌─────────────────────────┐
│  [← Back] Posting Sched │
├─────────────────────────┤
│  Platform: [LinkedIn ▼] │
├─────────────────────────┤
│  Default posting times: │
│                         │
│  Mon [09:00] [14:00] [+]│
│  Tue [09:00] [14:00]   │
│  Wed [09:00] [14:00]   │
│  Thu [09:00] [14:00]   │
│  Fri [09:00] [12:00]   │
│  Sat [Off]             │
│  Sun [Off]             │
│                         │
│  Max posts per day: [2] │
│  Timezone: [SGT ▼]      │
│                         │
│  [Copy to X] button     │
│  (copies this schedule  │
│   to X platform)        │
│                         │
│  [Save]                 │
└─────────────────────────┘

BEHAVIOR:
- Each day has configurable time slots (add/remove with + and ×)
- "Off" days are skipped by the scheduler
- Max posts per day caps the queue consumption
- Timezone auto-detected, user can override

API CONTRACT:
GET  /api/v1/schedule/settings?platform=linkedin
PATCH /api/v1/schedule/settings
```

#### 5.3 ToneProfileScreen
```
PURPOSE: View and edit tone profile settings

LAYOUT:
┌─────────────────────────┐
│  [← Back] Tone Profile  │
├─────────────────────────┤
│  Platform: [LinkedIn ▼] │
├─────────────────────────┤
│  Current voice:         │
│  "Professional, data-   │
│   driven, uses short    │
│   sentences. Moderate   │
│   use of emojis (1-2).  │
│   Opens with questions  │
│   or bold statements."  │
│                         │
│  [Edit Questionnaire]   │  ← Re-runs the wizard
│  [Re-analyze Posts]     │  ← Triggers fresh analysis
│                         │
│  Gold standard posts:   │
│  ┌─────────────────┐    │
│  │ Post 1 ✓        │    │
│  │ Post 2 ✓        │    │
│  │ Post 3 ✓        │    │
│  └─────────────────┘    │
│  [+ Add a post]          │
│                         │
│  [Save Changes]          │
└─────────────────────────┘
```

#### 5.4 GuardrailsScreen
```
PURPOSE: Content boundaries and safety settings

LAYOUT:
┌─────────────────────────┐
│  [← Back] Guardrails    │
├─────────────────────────┤
│  Topics to avoid:       │
│  [Politics ×] [Crypto ×]│
│  [Add topic...]          │
│                         │
│  Words/phrases to avoid:│
│  [guru ×] [hustle ×]    │
│  [Add word...]           │
│                         │
│  [Toggle] Factual       │
│         accuracy mode   │
│         "AI won't       │
│         introduce       │
│         claims not in   │
│         your input"     │
│                         │
│  [Toggle] Risk flagging │
│         "Flag drafts    │
│         that may be     │
│         brand-risky"    │
│                         │
│  [Save]                 │
└─────────────────────────┘
```

#### 5.5 ConnectedAccountsScreen
```
PURPOSE: Manage OAuth connections

LAYOUT:
┌─────────────────────────┐
│  [← Back] Accounts      │
├─────────────────────────┤
│  LinkedIn               │
│  ✓ Connected            │
│  [Disconnect]           │
│  Last synced: 2 hours ago│
│                         │
│  X / Twitter            │
│  ○ Not connected        │
│  [Connect]              │
│                         │
│  OAuth tokens expire    │
│  periodically. The app  │
│  will prompt you to     │
│  reconnect if needed.   │
└─────────────────────────┘

BEHAVIOR:
- Connected shows green checkmark, last sync time
- Not connected shows empty circle
- Disconnect → POST /api/v1/auth/:platform/disconnect → updates UI
- Connect → same OAuth flow as onboarding

API CONTRACT:
GET   /api/v1/auth/status
POST  /api/v1/auth/:platform/connect (URL)
POST  /api/v1/auth/:platform/disconnect
```

---

## Component Inventory

### UI Primitives (`src/components/ui/`)
- `Button` — Primary, secondary, ghost variants
- `IconButton` — Circular icon button with haptic feedback
- `Card` — Elevated container for draft/reply cards
- `Input` — Text input with label, error state
- `TextArea` — Multiline text input
- `Tag` — Pill-shaped label (for tags, platform badges)
- `ProgressBar` — Linear progress indicator
- `Toggle` — iOS-style on/off switch
- `Badge` — Small notification dot/counter
- `EmptyState` — Reusable empty state with icon + text + CTA
- `Snackbar` — Bottom notification toast
- `Modal` — Bottom sheet modal
- `LoadingScreen` — Full-screen loading with progress steps

### Domain Components (`src/components/draft/`)
- `DraftCard` — Swipeable card showing draft preview
- `DraftCardStack` — Manages stack of cards, handles swipe gestures
- `DraftDetail` — Expanded draft view with editing
- `RefineSheet` — Bottom sheet for refinement input
- `FeedbackSheet` — Bottom sheet for rejection feedback
- `PlatformSwitcher` — Filter tabs (All/LinkedIn/X)
- `CharacterCounter` — Live character count display

### Domain Components (`src/components/dump/`)
- `RecordButton` — Large circular mic button with states
- `WaveformVisualizer` — Audio waveform visualization
- `RecordingTimer` — MM:SS timer display
- `TextInput` — Text dump input
- `LinkInput` — URL input with preview
- `PhotoCapture` — Camera/gallery picker

### Domain Components (`src/components/feed/`)
- `ReplyCard` — Original post + reply preview
- `ReplyCardStack` — Swipeable stack of replies
- `SourcePostPreview` — Shows original post above reply

---

## Global State Requirements

### Zustand Slices Needed

#### 1. `userSlice`
```typescript
interface UserState {
  isAuthenticated: boolean;
  onboardingComplete: boolean;
  connectedAccounts: { linkedin: boolean; x: boolean };
  timezone: string;
}
```

#### 2. `toneProfileSlice`
```typescript
interface ToneProfileState {
  linkedin: ToneProfile | null;
  x: ToneProfile | null;
  guardrails: Guardrails;
  nicheTags: string[];
}
```

#### 3. `dumpSlice`
```typescript
interface DumpState {
  activeRecording: RecordingState | null;
  pendingDumps: Dump[];  // Local-first queue awaiting upload
  uploadQueue: UploadTask[];
}
```

#### 4. `draftSlice`
```typescript
interface DraftState {
  postDrafts: Draft[];
  replyDrafts: ReplyDraft[];
  currentIndex: number;
  filteredBy: 'all' | 'linkedin' | 'x';
}
```

#### 5. `scheduleSlice`
```typescript
interface ScheduleState {
  linkedin: ScheduleConfig;
  x: ScheduleConfig;
  queue: ScheduledPost[];
}
```

---

## Animations & Micro-interactions

- **Swipe right**: Card scales slightly, green check fades in, card flies right, haptic "success"
- **Swipe left**: Card scales slightly, red X fades in, card flies left, haptic "light"
- **Swipe up**: Card lifts upward, sheet slides up from bottom, haptic "medium"
- **Record button**: Pulse animation during recording, waveform responds to audio level
- **Draft approval**: Green confirmation snackbar slides up
- **Processing states**: Subtle skeleton loading on cards, not full-screen blocks
- **Empty states**: Gentle illustration, no static dead ends
- **Tab switch**: Smooth transition, preserve scroll position per tab

---

## Error UX Patterns

| Error | Pattern | Recovery |
|-------|---------|----------|
| No network | Snackbar "Offline — saved locally" | Auto-sync when online |
| OAuth expired | Modal "Reconnect your account" with 1-tap flow | Re-auth |
| Draft generation fail | Card with "Failed to generate" + [Retry] | Retry button |
| Transcription timeout | Inline "Still processing..." + poll | Background polling |
| Rate limit hit | Snackbar "Posting delayed — will retry" | Exponential backoff |
| API post fail | Draft marked "Failed" with reason + [Edit & retry] | User decides |

---

## Backend API Surface (Driven by UI)

See the UI screens above for the complete API contract. Summary:

```
AUTH
POST /api/v1/auth/:platform/connect     → Returns OAuth URL
POST /api/v1/auth/:platform/callback    → Handles OAuth callback
GET  /api/v1/auth/status                → Connection status
POST /api/v1/auth/:platform/disconnect  → Disconnects account

ONBOARDING
POST /api/v1/onboarding/tone-profile    → Submit questionnaire
POST /api/v1/onboarding/analyze         → Trigger post analysis
GET  /api/v1/onboarding/analysis-status → Poll analysis progress

DUMPS
POST /api/v1/dumps (multipart)          → Voice/photo upload
POST /api/v1/dumps/text                 → Text dump
POST /api/v1/dumps/link                 → Link dump
GET  /api/v1/dumps/:id/status           → Processing status

DRAFTS
GET  /api/v1/drafts?platform&status     → List drafts
PATCH /api/v1/drafts/:id                → Approve/reject/refine
POST /api/v1/drafts/:id/refine          → Refine with instructions
POST /api/v1/drafts/:id/feedback        → Submit feedback
GET  /api/v1/drafts/:id/detail          → Expanded draft

REPLIES
GET  /api/v1/replies/discover           → Get reply candidates
PATCH /api/v1/replies/:id               → Approve/reject/refine
POST /api/v1/replies/:id/refine         → Refine reply

SCHEDULE
GET  /api/v1/schedule/settings          → Get schedule config
PATCH /api/v1/schedule/settings         → Update schedule
GET  /api/v1/schedule/queue             → Posting queue

TONE
GET  /api/v1/tone-profile               → Get tone profiles
PATCH /api/v1/tone-profile              → Update tone
POST /api/v1/tone-profile/analyze       → Re-analyze posts

GUARDRAILS
GET  /api/v1/guardrails                 → Get guardrails
PATCH /api/v1/guardrails                → Update guardrails
```
