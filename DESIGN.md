# Social Studio — Design Doc

## Problem Statement
A blogger publishes a post and wants to share it across multiple social platforms. Each platform needs:
- Different image dimensions (square for Instagram, wide for X)
- Different caption voice (professional on LinkedIn, casual on Instagram)
- Scheduled publishing at the optimal time
- Reliable delivery without duplicates

## Solution Overview
A service that takes one blog post and generates a complete multi-platform social campaign, scheduled and published reliably through a clean adapter layer.

---

## Data Model

### campaigns
```sql
id UUID PRIMARY KEY
tenant_id UUID NOT NULL
title VARCHAR(255) NOT NULL
blog_url VARCHAR(512)
blog_excerpt TEXT
status ENUM('draft', 'scheduled', 'publishing', 'published', 'failed') DEFAULT 'draft'
scheduled_for TIMESTAMP
published_at TIMESTAMP
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
posts (per platform)

sql
id UUID PRIMARY KEY
campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE
platform VARCHAR(50) NOT NULL -- 'instagram', 'x', 'linkedin'
content TEXT NOT NULL
image_url VARCHAR(512)
image_variant VARCHAR(50)
external_id VARCHAR(255)
idempotency_key VARCHAR(255) UNIQUE NOT NULL
status ENUM('queued', 'publishing', 'published', 'failed') DEFAULT 'queued'
published_at TIMESTAMP
error_message TEXT
retry_count INTEGER DEFAULT 0
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
platform_tokens

sql
id UUID PRIMARY KEY
tenant_id UUID NOT NULL
platform VARCHAR(50) NOT NULL
encrypted_token TEXT NOT NULL
encrypted_refresh_token TEXT
iv VARCHAR(64) NOT NULL
auth_tag VARCHAR(128) NOT NULL
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
UNIQUE(tenant_id, platform)
delivery_webhooks

sql
id UUID PRIMARY KEY
post_id UUID REFERENCES posts(id) ON DELETE CASCADE
payload JSONB
signature VARCHAR(512)
verified BOOLEAN DEFAULT FALSE
processed_at TIMESTAMP
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
API Endpoints

Method	Endpoint	Description	Auth
POST	/campaigns	Create a campaign from a blog post	API Key
GET	/campaigns	List all campaigns	API Key
GET	/campaigns/:id	Get campaign status	API Key
GET	/campaigns/:id/posts	Get all platform posts	API Key
POST	/campaigns/:id/schedule	Schedule a campaign	API Key
POST	/campaigns/:id/publish	Publish immediately	API Key
POST	/webhook/delivery	Receive delivery confirmation (signed)	Webhook Signature
Adapter Interface

typescript
interface SocialPublisher {
    platform: string;
    publish(params: PublishParams): Promise<PublishResult>;
    getStatus(postId: string): Promise<PostStatus>;
    validateToken(token: string): Promise<boolean>;
    refreshToken(refreshToken: string): Promise<TokenResult>;
}

interface PublishParams {
    content: string;
    imageUrl?: string;
    idempotencyKey: string;
    token: string;
}

interface PublishResult {
    externalId: string;
    url?: string;
    status: 'published' | 'failed';
    error?: string;
}

interface PostStatus {
    externalId: string;
    status: 'queued' | 'published' | 'failed';
    publishedAt?: string;
}
Image Variant Specifications

Platform	Dimensions	Aspect Ratio	Crop Mode
Instagram	1080 x 1080	1:1	Center
X	1600 x 900	16:9	Center
Safe Zone: Subject must be within 80% center of image to avoid cropping.

Caption Composition

Shared Components

text
[Brand Voice] → defines tone (professional/casual/enthusiastic)
[Post Title] → headline of the blog post
[Post Excerpt] → 1-2 sentence summary
[Call to Action] → "Read more", "Learn more", "Share your thoughts"
[Hashtags] → platform-specific tags
Platform-Specific Rules

Platform	Voice	Length Limit	Style
Instagram	Casual, enthusiastic	2200 chars	Emojis, hashtags, @mentions
X	Concise, punchy	280 chars	Short, strong hook
LinkedIn	Professional, value-driven	3000 chars	Thought leadership, questions
Scheduling & Reliability

1. Durable Scheduling

BullMQ + Redis stores jobs persistently
Jobs survive server restarts
Failed jobs retry with exponential backoff
2. Idempotency

Each publish uses a unique idempotency_key
Format: {campaign_id}:{platform}:{uuid}
Same key = same result (no duplicates)
3. Rate Limit Handling

On 429, honor Retry-After header
Exponential backoff: 1s → 2s → 4s → 8s (max 60s)
Jitter added to prevent thundering herd
4. Webhook Verification

HMAC-SHA256 signature verification
Forged/modified webhooks → 400 Bad Request
Duplicate webhooks → ignored (idempotent)
5. Encrypted Tokens

AES-256-GCM with random IV
Tokens never logged, never committed
Encrypted at rest in the database
Flow Diagram

text
Client → POST /campaigns
         ↓
    [campaign created]
         ↓
    [image variants generated] → sharp resize/crop
         ↓
    [captions composed] → fragment-based prompt composition
         ↓
    [posts created per platform] → stored in DB
         ↓
    POST /campaigns/:id/schedule
         ↓
    [BullMQ job scheduled]
         ↓
    [Worker picks up at scheduled time]
         ↓
    [SocialPublisher interface]
         ↓
    ┌───────────────────────┐
    │ FakeInstagramAdapter   │
    │ FakeXAdapter           │
    └───────────────────────┘
         ↓
    [Fake Platform Server] → returns externalId
         ↓
    [Webhook: /webhook/delivery] ← signed callback
         ↓
    [Status updated: queued → published | failed]
Non-Goals (Explicit Scope Cut)

❌ No real social platform integration in core (fake platform only)
❌ No user-facing UI — APIs + simple status view only
❌ No advanced analytics (likes, comments, engagement)
❌ No approval workflow (draft → approved → scheduled)
❌ No A/B caption testing
❌ No brand templating (logo overlays)
❌ No multi-tenant authentication (single user for capstone)
Tech Stack

Component	Choice
Runtime	Node.js 20+
Framework	Express
Image Processing	Sharp
Scheduling	BullMQ + Redis
Encryption	Node crypto (AES-256-GCM)
Testing	Jest + Supertest
Fake Platform	Provided challenge-5-social server
Environment Variables

Variable	Description
PORT	Server port (default: 3000)
FAKE_PLATFORM_URL	URL of fake platform server
ENCRYPTION_KEY	32-char AES-256-GCM key
REDIS_URL	Redis connection string
LLM_BASE_URL	LLM provider for captions (optional)
LLM_API_KEY	LLM API key (optional)
LLM_MODEL	LLM model name (optional)
LLM_STUB	1 = stub mode (no real LLM calls)
LLM_ENABLED	1 = enabled
Estimated Timeline

Phase	Duration	Gate
Phase 0: Setup	1h	Repo created
Phase 1: Design	4-6h	Design doc signed off
Phase 2: Content Generation	8-12h	Images + captions produced
Phase 3: Publishing System	14-18h	Adapters + idempotency + rate limits
Phase 4: Production Reliability	12-16h	Scheduling + webhooks + tests
Phase 5: Demo Prep	2-3h	Demo rehearsed
Total: ~45-55 hours
