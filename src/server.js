const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/images', express.static(path.join(__dirname, '../images')));

// Platforms
app.get('/platforms', (req, res) => {
    const { PLATFORM_SPECS } = require('./services/imageService');
    const { PLATFORM_RULES } = require('./services/captionService');
    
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

// Tokens
const { storeToken, getTokens, getAllTokens } = require('./services/tokenService');
const { getPlatforms } = require('./services/publishService');

app.post('/tokens', (req, res) => {
    try {
        const { platform, token, refreshToken } = req.body;
        const tenantId = req.headers['x-tenant-id'] || 'default';

        if (!platform || !token) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['platform', 'token']
            });
        }

        const platforms = getPlatforms();
        if (!platforms.includes(platform)) {
            return res.status(400).json({
                error: `Invalid platform. Supported: ${platforms.join(', ')}`
            });
        }

        const tokenData = storeToken({ tenantId, platform, token, refreshToken });

        res.status(201).json({
            id: tokenData.id,
            platform: tokenData.platform,
            tenantId: tokenData.tenantId,
            created_at: tokenData.createdAt
        });

    } catch (error) {
        console.error('Error storing token:', error);
        res.status(500).json({
            error: 'Failed to store token',
            details: error.message
        });
    }
});

app.get('/tokens', (req, res) => {
    try {
        const tenantId = req.headers['x-tenant-id'] || 'default';
        const tokenList = getTokens(tenantId).map(t => ({
            id: t.id,
            platform: t.platform,
            tenantId: t.tenantId,
            created_at: t.createdAt
        }));
        res.json({ tokens: tokenList });
    } catch (error) {
        console.error('Error listing tokens:', error);
        res.status(500).json({
            error: 'Failed to list tokens',
            details: error.message
        });
    }
});

app.get('/tokens/all', (req, res) => {
    try {
        const allTokens = getAllTokens().map(t => ({
            id: t.id,
            platform: t.platform,
            tenantId: t.tenantId,
            created_at: t.createdAt
        }));
        res.json({ tokens: allTokens });
    } catch (error) {
        console.error('Error listing all tokens:', error);
        res.status(500).json({
            error: 'Failed to list tokens',
            details: error.message
        });
    }
});

// Campaigns
const campaignRoutes = require('./routes/campaigns');
const { router: webhookRoutes, setPostsRef } = require('./routes/webhooks');
const { router: analyticsRouter, setPostsRef: setAnalyticsPostsRef } = require('./routes/analytics');

setPostsRef(campaignRoutes.__posts);
setAnalyticsPostsRef(campaignRoutes.__posts);

app.use('/campaigns', campaignRoutes);
app.use('/webhook', webhookRoutes);
app.use('/analytics', analyticsRouter);

// Approval endpoints
app.post('/campaigns/:id/approve', (req, res) => {
    const { approveCampaign, getApproval } = require('./services/approvalService');
    const campaign = campaignRoutes.__campaigns[req.params.id];
    if (!campaign) {
        return res.status(404).json({ error: 'Campaign not found' });
    }

    const approval = getApproval(req.params.id);
    if (!approval) {
        return res.status(404).json({ error: 'Approval request not found' });
    }

    const updated = approveCampaign(req.params.id, 'admin', req.body.comments || 'Approved');
    campaign.status = 'approved';
    res.json({ success: true, approval: updated });
});

app.post('/campaigns/:id/reject', (req, res) => {
    const { rejectCampaign, getApproval } = require('./services/approvalService');
    const campaign = campaignRoutes.__campaigns[req.params.id];
    if (!campaign) {
        return res.status(404).json({ error: 'Campaign not found' });
    }

    const approval = getApproval(req.params.id);
    if (!approval) {
        return res.status(404).json({ error: 'Approval request not found' });
    }

    const updated = rejectCampaign(req.params.id, 'admin', req.body.comments || 'Rejected');
    campaign.status = 'rejected';
    res.json({ success: true, approval: updated });
});

app.post('/campaigns/:id/request-approval', (req, res) => {
    const { createApproval, getApproval } = require('./services/approvalService');
    const campaign = campaignRoutes.__campaigns[req.params.id];
    if (!campaign) {
        return res.status(404).json({ error: 'Campaign not found' });
    }

    const existing = getApproval(req.params.id);
    if (existing) {
        return res.status(400).json({ error: 'Approval already requested' });
    }

    const approval = createApproval(req.params.id, req.headers['x-user-id'] || 'user');
    campaign.status = 'pending_approval';
    res.json({ success: true, approval });
});

app.get('/campaigns/:id/approval', (req, res) => {
    const { getApproval } = require('./services/approvalService');
    const approval = getApproval(req.params.id);
    if (!approval) {
        return res.status(404).json({ error: 'Approval request not found' });
    }
    res.json(approval);
});

// Health
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404
app.use((req, res) => {
    res.status(404).json({ error: `Not found: ${req.method} ${req.url}` });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
    console.log(`\n🚀 Social Studio running at http://localhost:${PORT}`);
    console.log(`\n📋 Endpoints:`);
    console.log(`  GET    /platforms                      - Get platform specs`);
    console.log(`  POST   /tokens                         - Store OAuth token`);
    console.log(`  GET    /tokens                         - List tokens`);
    console.log(`  POST   /campaigns                      - Create a campaign`);
    console.log(`  GET    /campaigns                      - List campaigns`);
    console.log(`  GET    /campaigns/:id                  - Get campaign`);
    console.log(`  GET    /campaigns/:id/posts            - Get campaign posts`);
    console.log(`  POST   /campaigns/:id/publish          - Publish a campaign`);
    console.log(`  POST   /campaigns/:id/request-approval - Request approval`);
    console.log(`  POST   /campaigns/:id/approve          - Approve campaign`);
    console.log(`  POST   /campaigns/:id/reject           - Reject campaign`);
    console.log(`  GET    /campaigns/:id/approval         - Get approval status`);
    console.log(`  POST   /webhook/delivery               - Delivery webhook`);
    console.log(`  GET    /analytics/post/:postId         - Get post analytics`);
    console.log(`  GET    /analytics/campaign/:campaignId - Get campaign analytics`);
    console.log(`  POST   /analytics/ingest               - Ingest analytics`);
    console.log(`  POST   /analytics/track                - Track engagement`);
    console.log(`  GET    /health                         - Health check`);
});

module.exports = app;
