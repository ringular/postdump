# Architecture Overview — PostDump

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Mobile App (Expo)                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐  │
│  │  Dump    │  │  Drafts  │  │  Feed    │  │Settings │  │
│  │  Tab     │  │  Tab     │  │  Tab     │  │         │  │
│  │          │  │          │  │          │  │         │  │
│  │• Voice   │  │• Swipe   │  │• Reply   │  │• OAuth  │  │
│  │• Text    │  │  cards   │  │  discovery│  │• Tone   │  │
│  │• Photo   │  │• Schedule│  │• Topics  │  │• Profile│  │
│  │• Link    │  │• Refine  │  │• Drafts  │  │• Queue  │  │
│  └──────────┘  └──────────┘  └──────────┘  └─────────┘  │
│                                                          │
│  ┌──────────────────┐  ┌──────────────────────────────┐  │
│  │ Local Storage    │  │ Zustand Store                 │  │
│  │ • Voice files    │  │ • User preferences            │  │
│  │ • Draft cache    │  │ • Tone profiles               │  │
│  │ • Queue state    │  │ • Local queue                 │  │
│  └──────────────────┘  └──────────────────────────────┘  │
│                                                          │
│  ┌──────────────────┐  ┌──────────────────────────────┐  │
│  │ Expo Secure Store│  │ React Query                   │  │
│  │ • OAuth tokens   │  │ • Server state cache          │  │
│  │ • API keys       │  │ • Background sync            │  │
│  └──────────────────┘  └──────────────────────────────┘  │
└──────────────────────┬───────────────────────────────────┘
                       │ HTTPS
                       ▼
┌──────────────────────────────────────────────────────────┐
│                  Backend API (Express)                    │
│                                                           │
│  ┌─────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐ │
│  │  Auth   │ │  Draft   │ │  Post   │ │  Discovery   │ │
│  │  Routes │ │  Routes  │ │  Routes │ │  Routes      │ │
│  └────┬────┘ └────┬─────┘ └────┬─────┘ └──────┬───────┘ │
│       │           │             │               │         │
│  ┌────┴───────────┴─────────────┴───────────────┴──────┐ │
│  │               Service Layer                         │ │
│  │  ┌──────────┐ ┌─────────┐ ┌──────────┐ ┌────────┐  │ │
│  │  │  OAuth   │ │   AI    │ │Schedule  │ │ Social │  │ │
│  │  │ Service  │ │ Service │ │ Service  │ │ API    │  │ │
│  │  │          │ │         │ │          │ │Clients │  │ │
│  │  └──────────┘ └─────────┘ └──────────┘ └────────┘  │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐    │
│  │PostgreSQL│  │ Redis    │  │ Supabase Storage     │    │
│  │(Supabase)│  │(Bull jobs│  │(voice notes, media)  │    │
│  │          │  │ queue)   │  │                      │    │
│  └──────────┘  └──────────┘  └──────────────────────┘    │
└──────────────────────────────────────────────────────────┘
                       │
                       ▼
┌──────────────┐  ┌──────────────┐
│ LinkedIn API │  │     X API    │
└──────────────┘  └──────────────┘
```

## Data Flow

### Post Creation Flow
1. User records voice note → saved to local file system
2. File uploaded to Supabase Storage in background
3. Audio sent to Whisper API for transcription
4. Transcript + user's tone profile sent to LLM service
5. LLM returns platform-specific drafts (LinkedIn + X)
6. Drafts stored in PostgreSQL, cached locally
7. User sees drafts in swipe UI
8. User swipes → schedule via Bull queue → post via Social API clients

### Reply Discovery Flow
1. Backend polls LinkedIn/X feeds based on user's configured topics
2. Relevant posts identified by topic adjacency and engagement
3. LLM generates suggested replies in user's tone
4. Replies sent to mobile app via polling/push notification
5. User swipes through suggested replies

## Security Model

- OAuth tokens encrypted with Expo Secure Store (AES-256)
- API calls authenticated via JWT (short-lived) + refresh tokens
- Voice notes encrypted at rest in Supabase Storage
- All PII removed from AI prompts before sending to LLM
- Rate limiting on all API endpoints

## Phase 1 vs Phase 2 Scope

**Phase 1 (MVP):**
- Voice + text dumps
- LinkedIn + X post generation
- Swipe-based review
- Basic scheduling
- OAuth auth for both platforms

**Phase 2:**
- Photo/link inputs
- Reply discovery feed
- X threads + LinkedIn articles
- BYOK support
- Web dashboard

See product spec for full details.
