# flyrank-capstone-social-studio

Multi-Platform Social Campaign Publisher — one blog post → scheduled social campaign, published through a clean adapter layer.

## Quick Start

```bash
# Clone
git clone https://github.com/MoscowAbdelaal/flyrank-capstone-social-studio.git
cd flyrank-capstone-social-studio

# Install
npm install

# Set up environment
cp .env.example .env

# Start the fake platform server (in a separate terminal)
# npm run fake-platform

# Start the app
npm run dev
Architecture

text
[blog post] → caption composer → per-platform captions
            → image variant pipeline → per-platform images
            → scheduler → worker → SocialPublisher → platform adapters
            → webhook → status: queued → published | failed
Tech Stack

Node.js + Express
Sharp (image processing)
BullMQ + Redis (scheduling)
Fake platform server (provided)
Jest (tests)
