# Build Log — Social Studio Capstone

## AI Usage Log

| Date | Task | AI Used | What Changed |
|------|------|---------|--------------|
| 2026-08-15 | Initial setup | No | Manual setup |
| 2026-08-15 | Design doc | Yes | Refined data model and API design |
| 2026-08-15 | Image service | Yes | Sharp implementation |
| 2026-08-15 | Caption service | Yes | Platform-specific rules |
| 2026-08-15 | Adapters | Yes | Instagram, X, LinkedIn adapters |
| 2026-08-15 | Encryption | Yes | AES-256-GCM implementation |
| 2026-08-15 | Scheduler | Yes | BullMQ + Redis |
| 2026-08-15 | Webhooks | Yes | Signature verification |
| 2026-08-15 | Tests | Yes | Jest test suite |

## What AI Helped With
- Design doc structure
- Data model refinement
- API endpoint planning
- Adapter pattern implementation
- Test structure

## What AI Got Wrong
- Encryption key length (fixed manually)
- Linked platform specs (added manually)

## What I Changed
- Added LinkedIn platform support
- Fixed encryption key validation
- Added in-memory queue fallback for Redis
- Enhanced error handling
