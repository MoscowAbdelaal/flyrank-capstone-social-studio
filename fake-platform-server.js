const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

let posts = {};
let idCounter = 1;
let requestCount = 0;
const WEBHOOK_SECRET = 'whsec_test_secret_123';

app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/validate', (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token && token.startsWith('test-token')) {
        return res.status(200).json({ valid: true });
    }
    res.status(401).json({ error: 'Invalid token' });
});

app.post('/api/refresh', (req, res) => {
    const { refreshToken } = req.body;
    if (refreshToken) {
        res.json({
            accessToken: `refreshed-token-${Date.now()}`,
            refreshToken: refreshToken,
            expiresIn: 3600
        });
    } else {
        res.status(400).json({ error: 'Refresh token required' });
    }
});

app.post('/api/publish', (req, res) => {
    const { platform, content, imageUrl, idempotencyKey, token } = req.body;

    requestCount++;

    console.log(`📥 Publish request #${requestCount} for ${platform}`);

    // Validate token
    if (!token || !token.startsWith('test-token')) {
        return res.status(401).json({ error: 'Invalid token' });
    }

    // Check idempotency
    const existingPost = Object.values(posts).find(p => p.idempotencyKey === idempotencyKey);
    if (existingPost) {
        console.log(`  🔄 Duplicate request for ${platform}`);
        return res.status(409).json({
            error: 'Duplicate request',
            externalId: existingPost.id,
            url: existingPost.url
        });
    }

    // RATE LIMIT: Return 429 on every 3rd, 4th, and 5th request
    // This makes rate limiting more predictable for demo
    const rateLimit = requestCount % 5;
    if (rateLimit >= 3 && rateLimit <= 4) {
        console.log(`  🚫 Rate limit triggered on request #${requestCount}`);
        return res.status(429).json({
            error: 'Rate limit exceeded',
            retry_after: 30
        });
    }

    // Randomly return 429 (10% chance)
    if (Math.random() < 0.1) {
        console.log(`  🚫 Random rate limit on request #${requestCount}`);
        return res.status(429).json({
            error: 'Rate limit exceeded',
            retry_after: 30
        });
    }

    // Create the post
    const postId = `post-${idCounter++}`;
    const post = {
        id: postId,
        platform,
        content,
        imageUrl,
        idempotencyKey,
        status: 'published',
        url: `https://fake-platform.com/posts/${postId}`,
        publishedAt: new Date().toISOString()
    };
    posts[postId] = post;

    console.log(`  ✅ Published ${platform} as ${postId}`);

    res.status(201).json({
        id: postId,
        externalId: postId,
        url: post.url,
        status: 'published'
    });
});

app.get('/api/posts/:id', (req, res) => {
    const post = posts[req.params.id];
    if (!post) {
        return res.status(404).json({ error: 'Post not found' });
    }
    res.json({
        id: post.id,
        status: post.status,
        publishedAt: post.publishedAt
    });
});

app.post('/webhook/delivery', (req, res) => {
    const signature = req.headers['x-signature'];
    if (!signature) {
        return res.status(400).json({ error: 'Missing signature' });
    }

    const payload = JSON.stringify(req.body);
    const expectedSignature = crypto
        .createHmac('sha256', WEBHOOK_SECRET)
        .update(payload)
        .digest('hex');

    if (signature !== expectedSignature) {
        return res.status(400).json({ error: 'Invalid signature' });
    }

    const { postId, status } = req.body;
    if (postId && posts[postId]) {
        posts[postId].status = status || 'published';
        posts[postId].webhookReceivedAt = new Date().toISOString();
    }

    res.status(200).json({ status: 'received' });
});

app.listen(PORT, () => {
    console.log(`\n📡 Fake Platform Server running at http://localhost:${PORT}`);
    console.log(`  POST /api/publish - Publish a post`);
    console.log(`  GET  /api/posts/:id - Get post status`);
    console.log(`  GET  /api/validate - Validate token`);
    console.log(`  POST /webhook/delivery - Receive webhook`);
    console.log(`\n💡 Rate limit: Every 3rd-5th request returns 429`);
});
