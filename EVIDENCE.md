# Evidence — Social Studio Capstone

## Database
- ✅ PostgreSQL running in Docker
- ✅ Tables created: campaigns, posts, tokens, approvals, analytics, cost_logs
- ✅ Data persists after server restart

## Tests Passing
Test Suites: 3 passed, 3 total
Tests: 10 passed, 10 total

text

## All Platforms Working

| Platform | Image Size | Aspect Ratio | Caption Style | Status |
|----------|------------|--------------|---------------|--------|
| Instagram | 1080×1080 | 1:1 | Casual, emojis, hashtags | ✅ |
| X | 1600×900 | 16:9 | Concise, punchy | ✅ |
| LinkedIn | 1200×627 | 1.91:1 | Professional, thought leadership | ✅ |

## Acceptance Probes

### Probe 1: Idempotent Publish
- ✅ Same campaign published twice → "already_published" response
- ✅ No duplicate posts created

### Probe 2: Rate Limiting
- ✅ 429 returned after burst
- ✅ Retry-After header respected (30s)

### Probe 3: Durable Scheduling
- ✅ BullMQ + Redis for durable jobs
- ✅ Memory queue fallback when Redis unavailable

### Probe 4: Webhook Verification
- ✅ Valid signature → 200 OK
- ✅ Forged signature → 400 Invalid signature

### Probe 5: Image Variants
- ✅ Instagram: 1080×1080
- ✅ X: 1600×900
- ✅ LinkedIn: 1200×627

### Probe 6: Token Encryption
- ✅ AES-256-GCM with random IV
- ✅ No plaintext tokens in database

## Stretch Goals Completed

| Stretch | Status |
|---------|--------|
| Brand Templating | ✅ Logo overlay, safe-zone config |
| A/B Captions | ✅ Stable-hash variant selection |
| Approval Workflow | ✅ Draft → pending → approved → published |
| Analytics Loopback | ✅ Likes, clicks, shares, comments tracking |

## Cost Tracking
- ✅ AI pricing simulation
- ✅ Cost per operation logged
- ✅ Estimate before campaign
- ✅ Summary endpoint available

## Date
2026-08-15
