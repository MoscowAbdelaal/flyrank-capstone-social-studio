# flyrank-capstone-social-studio

Multi-Platform Social Campaign Publisher — one blog post → scheduled social campaign, published through a clean adapter layer.

## Overview

Take one blog post and turn it into a complete social media campaign:
- Generate platform-specific image variants (1080×1080 for Instagram, 1600×900 for X)
- Write platform-tailored captions (different voice per platform)
- Publish through a clean adapter layer
- Schedule for later with durable queuing
- Track status via signed webhooks

## Architecture
[blog post] → caption composer → per-platform captions
→ image variant pipeline → per-platform images
→ scheduler (BullMQ + Redis) → worker
→ SocialPublisher interface
├── FakeInstagramAdapter
└── FakeXAdapter
→ fake platform server
→ webhook → status: queued → published | failed

text

## Quick Start

```bash
# Clone
git clone https://github.com/MoscowAbdelaal/flyrank-capstone-social-studio.git
cd flyrank-capstone-social-studio

# Install
npm install

# Start Redis (required for scheduling)
docker run -d -p 6379:6379 redis

# Start the fake platform server (in a separate terminal)
node fake-platform-server.js

# Set up environment
cp .env.example .env

# Start the app
npm run dev
API Endpoints

Method	Endpoint	Description
POST	/campaigns	Create a campaign from a blog post
GET	/campaigns	List all campaigns
GET	/campaigns/:id	Get campaign details
GET	/campaigns/:id/posts	Get campaign posts
POST	/campaigns/:id/publish	Publish immediately
POST	/tokens	Store OAuth token
GET	/tokens	List stored tokens
GET	/platforms	Get platform specs
POST	/webhook/delivery	Delivery webhook
Tech Stack

Component	Choice
Runtime	Node.js 20+
Framework	Express
Image Processing	Sharp
Scheduling	BullMQ + Redis
Encryption	AES-256-GCM
Testing	Jest
Key Features

Image Variants

Instagram: 1080×1080 (1:1)
X: 1600×900 (16:9)
Platform-Tailored Captions

Platform	Style	Max Length
Instagram	Casual, emojis, hashtags	2200 chars
X	Concise, punchy	280 chars
LinkedIn	Professional, thought leadership	3000 chars
Reliability

Idempotent publishing — retries never create duplicates
Rate-limit handling — respects Retry-After with exponential backoff
Durable scheduling — jobs survive server restarts
Signed webhooks — only verified webhooks update status
Encrypted tokens — AES-256-GCM with random IV
Testing

bash
npm test
Demo Flow

Create a campaign from a blog post
Show generated images (square for Instagram, wide for X)
Show different captions per platform
Schedule a post for later
Watch the durable worker publish it
Hammer publish → idempotency (one post, not five)
Force a 429 → show rate-limit backoff
Send forged webhook → rejected (400)
Send valid webhook → status flips to published
License

MIT

Author

Moscow Abdelaal
