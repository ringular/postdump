postdump — PRODUCT SPECIFICATION (V1.0)


## 1. PRODUCT VISION

PostDump helps solo creators capture ideas effortlessly (voice, text, links) and transform them into on-brand, platform-specific social posts ready to publish or schedule. A Tinder-like swipe interface makes the review process frictionless — swipe right to post/schedule, swipe left to reject, swipe up to refine with feedback.

The second core feature: discover relevant posts/threads in your feed and get pre-drafted replies in your voice, also reviewed via the same swipe workflow.

Tagline: Capture in seconds. Publish with a swipe.


## 2. PROBLEM STATEMENT

Content creators have two main friction points:

Idea to post gap: Good thoughts happen at inconvenient moments. The effort of drafting, formatting, and adapting for each platform causes most ideas to be lost.

Engagement gap: Algorithms reward replying to others' posts, but finding relevant threads and crafting on-brand replies takes time many creators don't have.

Existing tools are either full social media schedulers (Buffer, Hootsuite) or raw AI writers — nothing bridges the capture, refine, approve, schedule loop natively on mobile.


## 3. TARGET USER

Solo creators, founders, and professionals who want to build in public on LinkedIn and X. They value:
- Speed over control in the capture phase
- Quality and authenticity in the output phase
- Consistent posting cadence without manual writing


## 4. CORE FEATURES (PHASE 1)


### 4.1 INPUT PIPELINE — THE DUMP

Users can dump raw ideas into the system via:

Voice notes: Recorded in-app. Stored locally first and uploaded in background to prevent data loss. Transcribed via cloud API (OpenAI Whisper or similar, prioritizing quality over latency). Tone/energy analysis is captured but is not the primary signal for post generation.

Text notes: Free-form typed input.

Link shares: Share a URL (article, tweet, LinkedIn post) from the share sheet. The system extracts content and lets the user dictate or type their reaction/thought.

Photo captures: Attach a photo with a voice or text caption.

Each input creates an Idea Card — a rough capture with timestamp, input type, and raw content.


### 4.2 AI POST GENERATION

For each Idea Card, the AI generates platform-specific drafts:

LinkedIn draft: Longer-form, professional tone, structured with hooks, body, and CTA.

X (Twitter) draft: Concise, punchy. Auto-splits into threaded tweets if the idea exceeds character limits.

Inputs to the generation engine:
- Raw content (transcript, text, link context)
- User tone profile (learned from past posts + onboarding questionnaire)
- Platform-specific formatting rules
- User niche/tags

Output: One draft per platform, stored as a Draft Card.


### 4.3 TONE & BRAND PROFILING

The system builds a per-user, per-platform tone profile:

A. Onboarding Questionnaire
- Writing style: casual vs formal, data-driven vs story-driven, provocative vs safe
- Topics/niche: onboarding tags (multi-select + free text)
- Forbidden topics/words: user-defined guardrails
- Examples of posts they are proud of (paste 3-5)

B. Profile Ingestion
- Post-OAuth, the system imports the user's last 50 posts from each connected platform
- Analyzes patterns: sentence length, emoji usage, hook structure, CTA style, formatting preferences

C. Profile Updating
- The tone profile is retrained/re-analyzed periodically (weekly) as new posts are published
- User can manually add gold standard posts at any time


### 4.4 THE REVIEW QUEUE — SWIPE INTERFACE

All generated Draft Cards and Reply Drafts land in a unified review queue.

Interactions:
- Swipe Right: Approve. Adds to the post queue for scheduling based on user schedule settings.
- Swipe Left: Reject. Prompt for quick feedback: "Why didn't you like this?" Options include: Wrong tone, Too long, Off-topic, Generic, Inaccurate, Other (free text). This feedback becomes a negative training signal.
- Swipe Up: Refine. Opens a free-text input where the user can give instructions: "Make it punchier", "Add a hook about AI agents", "Shorten by half", etc. The AI re-generates based on feedback, and the revised draft replaces the old one in the queue.
- Tap to expand: Full preview of the draft, platform-specific formatting rendered, character count, and inline edit capability.


### 4.5 SCHEDULING & AUTO-POSTING

- Users configure posting schedule per platform: days, times, timezone, frequency cap (max N posts/day)
- Approved drafts go into a queue and are posted automatically at scheduled slots
- FIFO within schedule constraints — earliest approved draft gets the next available slot
- Cross-posting supported: same idea can be approved for both platforms as separate drafts


### 4.6 REPLY DISCOVERY & DRAFTING

The system scans the user's LinkedIn/X feed for relevant posts to engage with.

Discovery Pipeline (Phase 1 scope):

## 1. Network-first: Posts from the user's connections/following on their feed

## 2. Keyword-based: Posts matching the user's niche tags (via platform search APIs)

Posts are ranked by relevance to user's niche and engagement potential.

For each discovered post:
- AI generates a reply draft in the user's voice
- Reply lands in the same swipe queue as regular post drafts
- Context display: the original post is shown above the reply draft so the user can judge relevance
- Viral discovery (topics adjacent to user's niche) is Phase 2


### 4.7 GUARDRAILS & SETTINGS

User-configurable guardrails section in settings:
- Content guardrails: Topics to avoid, tone boundaries, political/neutrality settings
- Factual accuracy toggle: When enabled, AI must not introduce claims/data not present in the original input
- Risk flagging: AI flags drafts that may be brand-risky (controversial takes, sensitive topics) for manual review
- Rejection feedback: Thumbs down prompts a quick reason selector to improve future drafts


### 4.8 MEDIA SUPPORT (PHASE 1 DATA MODEL, PHASE 2 IMPLEMENTATION)

- Data model supports media-rich posts: images, GIFs, videos, carousels
- Drafts include an optional media field with: Attached media URLs (user-uploaded) and placeholder image prompts stored for Phase 2 image generation
- Phase 1: media fields are stored but not processed/generated. UI shows media placeholder badges on drafts.


### 4.9 SETTINGS & PREFERENCES

- Posting schedule: Per-platform calendar with default times + timezone
- Platform auth: Connect/disconnect LinkedIn and X via OAuth
- Tone profile: View/edit current tone settings, add gold-standard posts, re-run profile analysis
- Niche tags: Edit topics of interest
- Guardrails: Configure content boundaries
- Account settings: Notification preferences, data privacy controls


## 5. ARCHITECTURE


### 5.1 TECH STACK

- Frontend: React Native / Expo (iOS + Android)
- Backend: Node.js or Python (FastAPI) on a cloud provider
- Database: PostgreSQL (relational, for structured data like users, drafts, schedules)
- AI Layer: OpenAI API or equivalent for transcription (Whisper) and text generation
- Platform APIs: LinkedIn API, X (Twitter) API v2
- Auth: OAuth 2.0 for LinkedIn and X
- Storage: S3-compatible (for voice note audio files, future media)


### 5.2 HIGH-LEVEL SYSTEM FLOW

Mobile App (React Native/Expo)
-> Voice Notes -> Transcription Service (Whisper API) -> Raw Text
-> Text Notes -> AI Post Generation + Tone Profile -> Draft Store (PostgreSQL)
-> Link Shares -> Review Queue API -> Mobile Swipe UI
-> Photo + Caption

Approved drafts -> Scheduler + Auto-Poster
-> LinkedIn API
-> X/Twitter API


### 5.3 CORE DATA MODEL

User: id, email, created_at, timezone, posting_schedule (JSON), frequency_caps (JSON)

ToneProfile: id, user_id, platform (linkedin|x), profile_data (JSON), last_updated

IdeaCard: id, user_id, input_type (voice|text|link|photo), raw_content, audio_url, link_metadata, created_at, status

DraftCard: id, user_id, idea_card_id, platform, content, media (JSON), status (draft|approved|rejected|posted|scheduled), feedback (JSON: reason, text), revision_count, created_at

ReplyDraft: id, user_id, source_post_id, source_platform, source_post_content, reply_content, status, feedback

ScheduleSlot: id, user_id, platform, draft_id, scheduled_at, posted_at, status

DiscoveredPost: id, user_id, platform, post_data (JSON: author, content, engagement), discovered_at


## 6. API SURFACE (BACKEND)

Authentication:
- POST /auth/linkedin/connect — Initiate LinkedIn OAuth flow
- POST /auth/twitter/connect — Initiate X OAuth flow
- GET /auth/status — Connection status for all platforms

Drafts:
- POST /ideas — Create a new idea (voice URL, text, link, photo)
- GET /drafts — List draft cards in review queue
- PATCH /drafts/:id — Update draft (approve via queue, reject, refine)
- POST /drafts/:id/feedback — Submit rejection/refinement feedback

Schedule:
- GET /schedule — View queue and upcoming posts
- PATCH /schedule/:id — Reorder, edit time, cancel [Phase 2]
- GET /schedule/settings — Get user posting schedule config
- PATCH /schedule/settings — Update posting schedule config

Tone & Profile:
- GET /tone-profile — Get current tone profiles per platform
- PATCH /tone-profile — Update tone settings
- POST /tone-profile/analyze — Trigger re-analysis from connected accounts

Replies:
- GET /replies/discover — Fetch discovered posts with draft replies
- PATCH /replies/:id — Approve, reject, or refine a reply
- POST /replies/:id/feedback — Submit feedback on reply drafts

Posts:
- POST /posts/publish — Manual publish now
- GET /posts/history — List published posts and their metadata


## 7. PHASED ROLLOUT

Phase 1 (MVP):
- Voice transcription via cloud API (quality-focused, not latency)
- Text and link input
- AI post generation (LinkedIn + X, separate drafts per platform)
- Tone profiling: mandatory onboarding questionnaire + past post ingestion
- AI infers thread vs single; user override as strong signal
- Swipe review: right (queue), left (reject + quick feedback), up (refine via free text)
- Posting schedule config per platform (days, times, timezone, frequency cap)
- Scheduling and auto-posting (FIFO queue based on user schedule)
- Reply discovery: network feed first, keyword-based next. Same swipe workflow for replies.
- Settings: guardrails, niche tags, posting schedule
- Media: data model support only, placeholder UI badges
- OAuth: connect/disconnect LinkedIn and X

Phase 2:
- Post analytics loop: Import engagement data (likes, comments, impressions) to refine future drafts
- Reply quality feedback: Thumbs up/down on reply drafts with learning from engagement results
- Queue management: Reorder drafts, pause/resume posting, edit before scheduled time
- Media generation: Actually generate or attach images using the stored prompts
- Viral post discovery: Algorithm to surface trending posts adjacent to user's niche
- Performance dashboard: Visual overview of posting cadence, best-performing posts
- Advanced scheduling: AI-suggested optimal posting times based on audience activity
- Multi-format outputs: Carousel posts, X (Twitter) threads, and LinkedIn Articles (long-form)

Phase 3 (Future):
- Web dashboard companion: Calendar view and post history browser
- Team/collaborative mode: Multiple users, shared brand voices, approval workflows
- Content calendar view: Monthly/weekly visual calendar of planned + published content
- A/B testing: Generate multiple variants of the same idea, test which performs better
- Cross-platform expansion: Instagram, Threads, Bluesky
- API for integrations: Webhook-based integrations with Notion, Obsidian, Readwise


## 8. NON-FUNCTIONAL REQUIREMENTS

- Mobile-first UX: All primary flows should work in under 3 taps from app open
- Latency: Transcription < 10s, draft generation < 15s after input
- Privacy: Voice notes stored locally first, then encrypted on upload. Raw audio can be deleted after transcription (configurable)
- Rate limit handling: Queue delays posts if API rate limits hit; notifies user
- Error resilience: Failed posts are marked and retried with exponential backoff; user notified after max retries


## 9. RISKS & MITIGATIONS

LinkedIn/X API restrictions on posting -> Implement fallback to copy to clipboard flow if API posting fails. Monitor API policy changes.

AI generates off-brand or inaccurate content -> Guardrails + rejection feedback loop. User always has final approval before posting.

User finds tone profile inaccurate -> Manual override of tone settings. Ability to mark posts as gold standards. Re-analysis on demand.

Swipe fatigue (too many low-quality drafts) -> Adjustable draft quality threshold. User can set max drafts per input.

OAuth token revocation by platforms -> Graceful re-auth flow. Queue holds drafts until reconnection.


## 10. SUCCESS METRICS (MVP)

- Idea-to-draft conversion rate: % of idea dumps that result in at least one approved draft
- Draft approval rate: % of generated drafts that are swiped right
- Time saved: Average time from idea capture to post published vs manual writing
- Posting frequency consistency: Standard deviation of daily posts (target: more consistent over time)
- Reply engagement rate: % of approved reply drafts that generate a response from the original author


## 11. OPEN QUESTIONS -- RESOLVED


## 1. Should we include LinkedIn Articles (long-form) in future phases, or keep it to posts only?
DECIDED: Yes -- X (Twitter) threads and LinkedIn Articles in Phase 2.

## 2. Pricing model — freemium SaaS, pay-per-use credits, or flat subscription?
DECIDED: Subscription with limits per tier. Start with a single tier in Phase 1. Phase 2 introduces multiple tiers (TBD) and potentially BYOK (Bring Your Own Key).

## 3. Should voice notes be stored locally first and uploaded in background, or streamed directly to transcription API?
DECIDED: Store locally first, upload in background. Prevents data loss and avoids frustrating the user if the API is slow or unavailable.

## 4. Do we need a web dashboard companion to the mobile app for viewing the calendar/history?
DECIDED: Yes, but pushed to Phase 3. Mobile-only for Phases 1 and 2.

## 5. Should the onboarding questionnaire be optional for instant value, or required before first draft?
DECIDED: Mandatory. Better initial quality from day one rather than low-quality first drafts that frustrate the user.