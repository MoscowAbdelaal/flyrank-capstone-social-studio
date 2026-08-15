const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { generateCampaignContent } = require('../services/contentService');
const { getPlatformSpecs } = require('../services/imageService');
const { PLATFORM_RULES } = require('../services/captionService');

const router = express.Router();

// In-memory storage for demo (will be replaced with DB later)
let campaigns = {};
let posts = {};

/**
 * POST /campaigns
 * Create a new campaign from a blog post
 */
router.post('/', async (req, res) => {
    try {
        const { title, excerpt, url, sourceImagePath, tone = 'casual' } = req.body;

        // Validate required fields
        if (!title || !url) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['title', 'url'],
                received: Object.keys(req.body)
            });
        }

        // Create campaign
        const campaignId = uuidv4();
        const campaign = {
            id: campaignId,
            title,
            excerpt: excerpt || '',
            url,
            status: 'draft',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        campaigns[campaignId] = campaign;

        // Generate content
        const content = await generateCampaignContent({
            campaignId,
            title,
            excerpt: excerpt || '',
            url,
            sourceImagePath: sourceImagePath || null,
            tone,
            baseUrl: `${req.protocol}://${req.get('host')}`
        });

        // Create posts for each platform
        const platformPosts = {};
        for (const [platform, caption] of Object.entries(content.captions)) {
            const postId = uuidv4();
            const post = {
                id: postId,
                campaignId,
                platform,
                content: caption,
                imageUrl: content.variants?.[platform]?.url || null,
                imageVariant: content.variants?.[platform] || null,
                idempotencyKey: `${campaignId}:${platform}:${uuidv4()}`,
                status: 'queued',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };
            posts[postId] = post;
            platformPosts[platform] = post;
        }

        // Save campaign with posts reference
        campaign.posts = platformPosts;

        res.status(201).json({
            campaign,
            posts: platformPosts,
            content: {
                captions: content.captions,
                variants: content.variants,
                imageError: content.imageError
            }
        });

    } catch (error) {
        console.error('Error creating campaign:', error);
        res.status(500).json({
            error: 'Failed to create campaign',
            details: error.message
        });
    }
});

/**
 * GET /campaigns
 * List all campaigns
 */
router.get('/', (req, res) => {
    const campaignList = Object.values(campaigns).map(c => ({
        id: c.id,
        title: c.title,
        status: c.status,
        created_at: c.created_at
    }));
    res.json({ campaigns: campaignList });
});

/**
 * GET /campaigns/:id
 * Get a specific campaign
 */
router.get('/:id', (req, res) => {
    const campaign = campaigns[req.params.id];
    if (!campaign) {
        return res.status(404).json({ error: 'Campaign not found' });
    }
    res.json(campaign);
});

/**
 * GET /campaigns/:id/posts
 * Get all posts for a campaign
 */
router.get('/:id/posts', (req, res) => {
    const campaign = campaigns[req.params.id];
    if (!campaign) {
        return res.status(404).json({ error: 'Campaign not found' });
    }

    const campaignPosts = Object.values(posts).filter(p => p.campaignId === req.params.id);
    res.json({ posts: campaignPosts });
});

/**
 * GET /platforms
 * Get platform specifications
 */
router.get('/platforms', (req, res) => {
    const platforms = {};
    for (const [name, specs] of Object.entries(getPlatformSpecs())) {
        platforms[name] = {
            ...specs,
            captionRules: PLATFORM_RULES[name]
        };
    }
    res.json({ platforms });
});

// Add posts and campaigns to the router (for testing)
router.__posts = posts;
router.__campaigns = campaigns;

module.exports = router;
