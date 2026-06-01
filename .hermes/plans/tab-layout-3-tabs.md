## Summary
Restructure the app from 4 tabs (Feed, Drafts, Dump, Schedule) to 3 tabs (Drafts, Dump, Schedule). Merge feed reply-drafts into the main drafts pipeline. Replace the Schedule tab's config-only UI with a proper month calendar view showing approved post slots.

## Phase 1 — Remove Feed tab, merge into Drafts

### 1.1 Draft model: add source + type fields
- Extend `Draft` interface in `src/store/slices/draftsSlice.ts`:
  - `source?: 'dump' | 'post'` — where the draft came from
  - `draftType?: 'post' | 'comment' | 'article'` — what kind of content
  - `sourcePost?: { author: string; handle: string; preview: string; platform: string; url?: string }` — original post metadata, only present when source='post'
- Add `setDraftSource` to the slice for setting these when drafts are created/fetched
- Update `mapBackendDraft` in the API service to extract these from backend responses

### 1.2 Drafts screen: add source/type filter chips
- Extend `FILTERS` array and `filterPlatform` logic in `app/(tabs)/drafts.tsx` to include source filters:
  - Source chips: All, From Dump, From Feed
  - Platform chips: All, LinkedIn, X (existing)
  - These stack as two rows or combine into one scrollable row
- Filter function checks both `source` and `platform` against selected filters

### 1.3 SwipeStack card: render reply drafts with source post
- Modify `src/components/draft/SwipeStack.tsx` card rendering:
  - When `draft.source === 'post'` and `draft.sourcePost` exists:
    - Show a compact source post card ABOVE the draft body (author avatar, handle, original text, platform badge)
    - The draft body is shown as "Your reply" with a divider label
  - When `draft.source === 'dump'` (or undefined for backwards compat):
    - Show source dump text if `sourceDumpText` exists (like detail view already does)
    - Then the draft body as normal
- The swipe actions (approve/reject/refine/tap) remain identical regardless of source

### 1.4 Remove Feed tab
- Delete `app/(tabs)/feed.tsx`
- Delete `app/feed/reply-detail.tsx` (the reply flow now happens in drafts)
- Delete `src/store/slices/feedSlice.ts`
- Delete `src/api/services/feed.ts` 
- Remove `FeedSlice` from store index.ts `AppStore` union type and combined factory
- Update `app/(tabs)/_layout.tsx`: remove the `feed` Tabs.Screen
- Update `app.json` or any redirects that point to `/(tabs)/feed` → point to `/(tabs)/drafts`
- Clean up any remaining feed imports in other files

## Phase 2 — Reorder tabs to Drafts, Dump, Schedule

### 2.1 Tab order
- Tab 0: Drafts (was tab 1)
- Tab 1: Dump (center "+" button, stays where it is)
- Tab 2: Schedule (was tab 3)

### 2.2 Update tab layout
- In `app/(tabs)/_layout.tsx`:
  - Reorder `<Tabs.Screen>` elements: drafts first, dump, schedule last
  - Keep the dump center button styling (floating + icon)
  - Change Drafts icon from `FileText` to something more appropriate if desired (keep `FileText` for now — it fits)
- Verify onboarding redirects still go to `/(tabs)/drafts` instead of `/(tabs)/feed`

## Phase 3 — Schedule calendar view (month view)

### 3.1 Calendar component
- Create `src/components/schedule/PostScheduleCalendar.tsx`
- Month calendar grid layout:
  - Header row: Sun-Sat day labels
  - Grid cells: 5-6 rows × 7 columns for the month
  - Each day cell shows the date number
  - Days with scheduled posts show colored dots (LinkedIn = blue, X = light gray)
  - Selected day → bottom sheet or inline list of that day's posts
  - Today's date highlighted
  - Month navigation: ← → arrows with month/year title
- Start with month view only, but structure the component so week/day views can be added later (pass `viewMode` as prop, default 'month')

### 3.2 Frequency controls
- Keep the interval (Daily/Weekly/Monthly) and frequency stepper from the existing Schedule screen
- Place them above the calendar in a collapsible drawer or a fixed header section
- When frequency/interval changes:
  - Recalculate future slot positions on the calendar
  - Trigger `saveConfig()` backend sync (debounced, already exists)
  - Calendar dots auto-update to reflect new distribution

### 3.3 Slot calculation
- From the approved drafts in the store and the frequency/interval settings, calculate which dates get posts
- Pure function `computeSlots(drafts: Draft[], config: ScheduleConfig): Date[]` in `src/utils/schedule.ts`
- Drafts marked `status: 'approved'` are the pool — distribute them across the next N days based on frequency
- Show empty slots differently (hollow dot) vs filled slots (solid dot with platform color)

### 3.4 Data integration
- `ScheduleTabScreen` already syncs config from backend on mount via `syncConfig(userId)`
- On mount, also call `fetchDrafts(userId)` to get approved drafts for slot display
- Auto-save is already debounced 800ms in the existing screen
- Keep the existing `scheduleDraft` and `cancelSlot` actions in the slice for future use

### 3.5 Replace old schedule screen
- `app/(tabs)/schedule.tsx` becomes the calendar screen
- Remove the old `PlatformSchedule` component and card-based config UI
- Keep the `useEffect` hooks for syncConfig and auto-save
- The frequency controls move into a compact header section

## Phase 4 — Verify & cleanup

### 4.1 TypeScript check
- Run `npx tsc --noEmit` to catch any broken imports from removed files

### 4.2 Metro bundle check
- `npx expo start` and verify no import errors
- Verify web bundle compiles successfully

### 4.3 Git commit
- Commit with message: `feat: 3-tab layout — merge feed into drafts, schedule calendar view`

## Files to create
- `src/components/schedule/PostScheduleCalendar.tsx` — month calendar component
- `src/utils/schedule.ts` — `computeSlots()` and date helpers

## Files to modify
- `src/store/slices/draftsSlice.ts` — add source/type/sourcePost fields + filter
- `src/api/services/drafts.ts` — update mapper for new fields
- `app/(tabs)/drafts.tsx` — add source filter chips
- `src/components/draft/SwipeStack.tsx` — render reply draft cards with source post
- `app/(tabs)/_layout.tsx` — remove feed tab, reorder to 3 tabs
- `app/(tabs)/schedule.tsx` — full rewrite to calendar view
- `src/store/index.ts` — remove FeedSlice
- Any redirects pointing to `/(tabs)/feed`

## Files to delete
- `app/(tabs)/feed.tsx`
- `app/feed/reply-detail.tsx`
- `src/store/slices/feedSlice.ts`
- `src/api/services/feed.ts`
