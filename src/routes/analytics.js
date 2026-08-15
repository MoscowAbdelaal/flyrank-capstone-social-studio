const express = require('express');
const { getAnalytics, getCampaignAnalytics, trackEngagement, ingestPlatformAnalytics } = require('../services/analyticsService');

const router = express.Router();

// In-memory posts reference
let posts = {};

function setPostsRef(postsRef) {
    posts = postsRef;
}

// GET /analytics/post/:postId
router.get('/post/:postId', (req, res) => {
    const data = getAnalytics(req.params.postId);
    if (!data) {
        return res.status(404).json({ error: 'Post analytics not found' });
    }
    res.json(data);
});

// GET /analytics/campaign/:campaignId
router.get('/campaign/:campaignId', (req, res) => {
    const campaignPosts = Object.values(posts).filter(p => p.campaignId === req.params.campaignId);
    const data = getCampaignAnalytics(req.params.campaignId, campaignPosts);
    res.json(data);
});

// POST /analytics/ingest
router.post('/ingest', (req, res) => {
    const { postId, platform, likes, clicks, shares, comments, impressions } = req.body;

    if (!postId) {
        return res.status(400).json({ error: 'postId required' });
    }

    const data = ingestPlatformAnalytics(postId, { likes, clicks, shares, comments, impressions });
    res.json({ success: true, data });
});

// POST /analytics/track
router.post('/track', (req, res) => {
    const { postId, eventType, data } = req.body;

    if (!postId || !eventType) {
        return res.status(400).json({ error: 'postId and eventType required' });
    }

    const validEvents = ['like', 'click', 'share', 'comment', 'impression'];
    if (!validEvents.includes(eventType)) {
        return res.status(400).json({ error: `Invalid eventType. Valid: ${validEvents.join(', ')}` });
    }

    const entry = trackEngagement(postId, eventType, data);
    res.json({ success: true, entry });
});

module.exports = { router, setPostsRef };
