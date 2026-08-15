# flyrank-capstone-social-studio

**Multi-Platform Social Campaign Publisher**

One blog post → scheduled social campaign, published through a clean adapter layer.

---

## Quick Start

```bash
# Clone
git clone https://github.com/MoscowAbdelaal/flyrank-capstone-social-studio.git
cd flyrank-capstone-social-studio

# Install
npm install

# Start PostgreSQL
docker run -d --name social-studio-db -e POSTGRES_USER=social -e POSTGRES_PASSWORD=social123 -e POSTGRES_DB=social_studio -p 5432:5432 postgres:15-alpine

# Start Redis
docker run -d -p 6379:6379 redis

# Start the fake platform server (in a separate terminal)
node fake-platform-server.js

# Set up environment
cp .env.example .env

# Start the app
npm run dev
Architecture

text
[blog post] → caption composer → per-platform captions
            → image variant pipeline → per-platform images
            → scheduler (BullMQ + Redis) → worker
            → SocialPublisher interface
                ├── Instagram adapter
                ├── X adapter
                └── LinkedIn adapter
            → fake platform server
            → webhook → status: queued → published | failed
Features

Core

✅ 3 platform adapters (Instagram, X, LinkedIn)
✅ Image variants (1080×1080, 1600×900, 1200×627)
✅ Platform-tailored captions
✅ Idempotent publishing
✅ Rate-limit handling (429 + Retry-After)
✅ Durable scheduling (BullMQ + Redis)
✅ Signed webhook verification
✅ Encrypted OAuth tokens (AES-256-GCM)
✅ PostgreSQL database
Stretch Goals

✅ Brand templating (logo overlay + safe-zone config)
✅ A/B captions (stable-hash variant selection)
✅ Approval workflow (draft → pending → approved → published)
✅ Analytics loopback (likes, clicks, shares, comments)
✅ Cost tracking (AI pricing simulation)
API Endpoints

Method	Endpoint	Description
GET	/platforms	Get platform specs
POST	/tokens	Store OAuth token
GET	/tokens	List tokens
POST	/campaigns	Create a campaign
GET	/campaigns	List campaigns
GET	/campaigns/:id	Get campaign
GET	/campaigns/:id/posts	Get campaign posts
POST	/campaigns/:id/publish	Publish a campaign
POST	/campaigns/:id/request-approval	Request approval
POST	/campaigns/:id/approve	Approve campaign
POST	/campaigns/:id/reject	Reject campaign
GET	/campaigns/:id/approval	Get approval status
POST	/webhook/delivery	Delivery webhook
GET	/analytics/post/:postId	Get post analytics
GET	/analytics/campaign/:campaignId	Get campaign analytics
POST	/analytics/ingest	Ingest analytics
POST	/analytics/track	Track engagement
GET	/cost/estimate	Estimate campaign cost
GET	/cost/total	Get total cost
GET	/cost/logs	Get cost logs
GET	/cost/summary	Get cost summary
GET	/health	Health check
Tech Stack

Component	Choice
Runtime	Node.js 20+
Framework	Express
Database	PostgreSQL 15
Image Processing	Sharp
Scheduling	BullMQ + Redis
Encryption	AES-256-GCM
Testing	Jest
Fake Platform	Custom local server
Testing

bash
npm test
Test Results

text
Test Suites: 3 passed, 3 total
Tests:       10 passed, 10 total
Demo Flow

Create a campaign from a blog post
Show generated images (Instagram square, X wide, LinkedIn horizontal)
Show different captions per platform
Request approval → approve → schedule
Watch the durable worker publish it
Hammer publish → idempotency (one post, not five)
Force a 429 → show rate-limit backoff
Send forged webhook → rejected (400)
Send valid webhook → status flips to published
Check analytics → likes, clicks, shares tracked
License

MIT

Author

Moscow Abdelaal
