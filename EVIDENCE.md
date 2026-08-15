# Evidence — Social Studio Capstone

## Tests Passing
Test Suites: 3 passed, 3 total
Tests: 10 passed, 10 total

text

## Probes

### Probe 1: Content Generation
- ✅ Image variants correctly sized (1080×1080, 1600×900)
- ✅ Captions generated for all platforms
- ✅ Placeholder images generated when no source provided

### Probe 2: Publishing
- ✅ Idempotent publish (same request → one post)
- ✅ Rate-limit handling (429 + Retry-After)
- ✅ Token encryption (AES-256-GCM)

### Probe 3: Tests
- ✅ Dimensions per platform
- ✅ Idempotent publish (duplicate → one)
- ✅ Forged webhook rejected
- ✅ 429 respected

## API Endpoints Working
- ✅ POST /campaigns
- ✅ GET /campaigns
- ✅ GET /campaigns/:id
- ✅ GET /campaigns/:id/posts
- ✅ POST /campaigns/:id/publish
- ✅ POST /tokens
- ✅ GET /tokens
- ✅ GET /platforms
- ✅ POST /webhook/delivery

## All tests passing on 2026-08-15
