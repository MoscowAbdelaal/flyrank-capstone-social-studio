const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { generateCampaignContent } = require('../services/contentService');
const { getPlatformSpecs, PLATFORM_SPECS } = require('../services/imageService');
const { PLATFORM_RULES } = require('../services/captionService');
const { publishPost, generateIdempotencyKey, getPlatforms } = require('../services/publishService');
const { storeToken, getToken, decryptToken, getTokens } = require('../services/tokenService');

const router = express.Router();

// In-memory storage (will be replaced with DB later)
let campaigns = {};
let posts = {};

// ============================================
// PLATFORMS (Moved to the top for clarity)
// ============================================

/**
 * GET /platforms
 * Get platform specifications
 */
router.get('/platforms', (req, res) => {
    const platforms = {};
    for (const [name, specs] of Object.entries(PLATFORM_SPECS)) {
        platforms[name] = {
            ...specs,
            captionRules: PLATFORM_RULES[name] || null,
            requiresToken: true
        };
    }
    res.json({ platforms });
});

// ============================================
// CAMPAIGN CRUD
// ============================================

/**
 * POST /campaigns
 * Create a new campaign from a blog post
 */
router.post('/', async (req, res) => {
    try {
        const { title, excerpt, url, sourceImagePath, tone = 'casual' } = req.body;

        if (!title || !url) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['title', 'url'],
                received: Object.keys(req.body)
            });
        }

        const campaignId = uuidv4();
        const campaign = {
            id: campaignId,
            tenantId: req.headers['x-tenant-id'] || 'default',
            title,
            excerpt: excerpt || '',
            url,
            status: 'draft',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        campaigns[campaignId] = campaign;

        const content = await generateCampaignContent({
            campaignId,
            title,
            excerpt: excerpt || '',
            url,
            sourceImagePath: sourceImagePath || null,
            tone,
            baseUrl: `${req.protocol}://${req.get('host')}`
        });

        const platformPosts = {};
        for (const [platform, caption] of Object.entries(content.captions)) {
            const postId = uuidv4();
            const idempotencyKey = generateIdempotencyKey(campaignId, platform);
            const post = {
                id: postId,
                campaignId,
                platform,
                content: caption,
                imageUrl: content.variants?.[platform]?.url || null,
                imageVariant: content.variants?.[platform] || null,
                idempotencyKey,
                status: 'queued',
                retryCount: 0,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };
            posts[postId] = post;
            platformPosts[platform] = post;
        }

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
    const tenantId = req.headers['x-tenant-id'] || 'default';
    const campaignList = Object.values(campaigns)
        .filter(c => c.tenantId === tenantId)
        .map(c => ({
            id: c.id,
            title: c.title,
            status: c.status,
            postCount: Object.keys(c.posts || {}).length,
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

// ============================================
// PUBLISHING
// ============================================

/**
 * POST /campaigns/:id/publish
 * Publish a campaign immediately
 */
router.post('/:id/publish', async (req, res) => {
    try {
        const campaign = campaigns[req.params.id];
        if (!campaign) {
            return res.status(404).json({ error: 'Campaign not found' });
        }

        const tenantId = req.headers['x-tenant-id'] || 'default';
        const campaignPosts = Object.values(posts).filter(p => p.campaignId === req.params.id);

        if (campaignPosts.length === 0) {
            return res.status(400).json({ error: 'No posts found for this campaign' });
        }

        const results = {};
        let allSuccess = true;

        for (const post of campaignPosts) {
            // Check if already published
            if (post.status === 'published') {
                results[post.platform] = {
                    success: true,
                    status: 'already_published',
                    postId: post.id
                };
                continue;
            }

            // Get token for this platform
            const tokenData = getToken(tenantId, post.platform);
            if (!tokenData) {
                results[post.platform] = {
                    success: false,
                    error: `No token found for ${post.platform}. Please authenticate first.`,
                    status: 'failed'
                };
                allSuccess = false;
                continue;
            }

            // Publish the post
            try {
                const result = await publishPost({
                    platform: post.platform,
                    content: post.content,
                    imageUrl: post.imageUrl,
                    idempotencyKey: post.idempotencyKey,
                    tokenData
                });

                if (result.success) {
                    post.status = 'published';
                    post.externalId = result.externalId;
                    post.url = result.url;
                    post.published_at = new Date().toISOString();
                    post.updated_at = new Date().toISOString();

                    results[post.platform] = {
                        success: true,
                        externalId: result.externalId,
                        url: result.url,
                        status: 'published'
                    };
                } else {
                    post.status = 'failed';
                    post.error_message = result.error;
                    post.updated_at = new Date().toISOString();

                    results[post.platform] = {
                        success: false,
                        error: result.error,
                        isRateLimit: result.isRateLimit,
                        retryAfter: result.retryAfter,
                        status: 'failed'
                    };
                    allSuccess = false;
                }
            } catch (error) {
                console.error(`Error publishing to ${post.platform}:`, error);
                post.status = 'failed';
                post.error_message = error.message;
                post.updated_at = new Date().toISOString();

                results[post.platform] = {
                    success: false,
                    error: error.message,
                    status: 'failed'
                };
                allSuccess = false;
            }
        }

        // Update campaign status
        campaign.status = allSuccess ? 'published' : 'partial';
        campaign.updated_at = new Date().toISOString();

        res.json({
            campaignId: campaign.id,
            status: campaign.status,
            results
        });

    } catch (error) {
        console.error('Error publishing campaign:', error);
        res.status(500).json({
            error: 'Failed to publish campaign',
            details: error.message
        });
    }
});

// ============================================
// TOKEN MANAGEMENT
// ============================================

/**
 * POST /tokens
 * Store OAuth token for a platform
 */
router.post('/tokens', (req, res) => {
    try {
        const { platform, token, refreshToken } = req.body;
        const tenantId = req.headers['x-tenant-id'] || 'default';

        if (!platform || !token) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['platform', 'token']
            });
        }

        // Validate platform
        const platforms = getPlatforms();
        if (!platforms.includes(platform)) {
            return res.status(400).json({
                error: `Invalid platform. Supported: ${platforms.join(', ')}`
            });
        }

        const tokenData = storeToken({ tenantId, platform, token, refreshToken });

        // Remove sensitive data from response
        const response = {
            id: tokenData.id,
            platform: tokenData.platform,
            created_at: tokenData.createdAt
        };

        res.status(201).json(response);

    } catch (error) {
        console.error('Error storing token:', error);
        res.status(500).json({
            error: 'Failed to store token',
            details: error.message
        });
    }
});

/**
 * GET /tokens
 * List tokens for the tenant
 */
router.get('/tokens', (req, res) => {
    const tenantId = req.headers['x-tenant-id'] || 'default';
    const tokenList = getTokens(tenantId).map(t => ({
        id: t.id,
        platform: t.platform,
        created_at: t.createdAt
    }));
    res.json({ tokens: tokenList });
});

// Export for testing
router.__posts = posts;
router.__campaigns = campaigns;

module.exports = router;
