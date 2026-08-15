const express = require('express');
const crypto = require('crypto');

const router = express.Router();

// In-memory storage for posts (will be shared with campaigns)
// This will be connected to the DB later
let posts = {};

// Set posts reference from campaigns router
function setPostsRef(postsRef) {
    posts = postsRef;
}

/**
 * POST /webhook/delivery
 * Receive delivery confirmation from the fake platform
 */
router.post('/delivery', (req, res) => {
    try {
        const signature = req.headers['x-signature'];
        const webhookSecret = process.env.WEBHOOK_SECRET || 'whsec_test_secret_123';

        // Verify signature
        if (!signature) {
            return res.status(400).json({ error: 'Missing signature header' });
        }

        const payload = JSON.stringify(req.body);
        const expectedSignature = crypto
            .createHmac('sha256', webhookSecret)
            .update(payload)
            .digest('hex');

        if (signature !== expectedSignature) {
            console.warn('⚠️ Invalid webhook signature:', signature);
            return res.status(400).json({ error: 'Invalid signature' });
        }

        // Process the webhook
        const { postId, status, externalId, url, error } = req.body;

        if (!postId) {
            return res.status(400).json({ error: 'Missing postId' });
        }

        // Update the post status
        if (posts[postId]) {
            posts[postId].status = status || 'published';
            posts[postId].externalId = externalId || posts[postId].externalId;
            posts[postId].url = url || posts[postId].url;
            posts[postId].webhookReceivedAt = new Date().toISOString();
            if (error) {
                posts[postId].error_message = error;
            }
            console.log(`✅ Webhook processed for post ${postId}: ${status}`);
        } else {
            console.warn(`⚠️ Post not found for webhook: ${postId}`);
        }

        res.status(200).json({
            status: 'received',
            postId,
            processed: true,
        });

    } catch (error) {
        console.error('Webhook error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = { router, setPostsRef };
