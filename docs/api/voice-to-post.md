# Voice-to-Post API (Phase 1)

## Overview
API for processing voice dumps into platform-specific social media posts.

## Base URL
`/api/v1`

## Authentication
All endpoints require Bearer token (JWT from Supabase Auth).

## Endpoints

### 1. Create Dump (Upload Voice/Text)
```
POST /dumps
Content-Type: multipart/form-data
```

**Request:**
```json
{
  "type": "voice|text|link|photo",
  "content": "<text or file>",
  "toneEnergy": "<optional tone metadata>"
}
```

**Response:**
```json
{
  "id": "dump_abc123",
  "status": "processing",
  "message": "Voice note uploaded. Processing will begin shortly."
}
```

### 2. Get Drafts
```
GET /drafts?platform=linkedin|x&status=draft|scheduled|posted
```

**Response:**
```json
{
  "drafts": [Draft],
  "nextCursor": "cursor_xyz"
}
```

### 3. Update Draft (Refine)
```
PATCH /drafts/:id
```

**Request:**
```json
{
  "refinementInstruction": "Make this more provocative and add a hook"
}
```

### 4. Schedule Draft
```
POST /drafts/:id/schedule
```

**Request:**
```json
{
  "scheduledAt": "2024-03-20T09:00:00Z"
}
```

### 5. Post Immediately
```
POST /drafts/:id/post
```

### 6. Reject Draft
```
DELETE /drafts/:id
```
Or PATCH status to "rejected"

## AI Processing Flow
1. Voice note → Whisper API transcription
2. Transcription + Tone Profile → LLM prompt construction
3. LLM returns platform-specific drafts
4. Drafts stored and returned to client
