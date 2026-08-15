// Analytics store
let analytics = {};

function trackEngagement(postId, eventType, data = {}) {
    if (!analytics[postId]) {
        analytics[postId] = {
            postId,
            events: [],
            stats: {
                likes: 0,
                clicks: 0,
                shares: 0,
                comments: 0,
                impressions: 0
            }
        };
    }

    const entry = {
        eventType,
        data,
        timestamp: new Date().toISOString()
    };
    analytics[postId].events.push(entry);

    // Update stats
    const stats = analytics[postId].stats;
    switch (eventType) {
        case 'like':
            stats.likes++;
            break;
        case 'click':
            stats.clicks++;
            break;
        case 'share':
            stats.shares++;
            break;
        case 'comment':
            stats.comments++;
            break;
        case 'impression':
            stats.impressions++;
            break;
    }

    return entry;
}

function getAnalytics(postId) {
    return analytics[postId] || null;
}

function getCampaignAnalytics(campaignId, posts) {
    const campaignAnalytics = {
        campaignId,
        total: {
            likes: 0,
            clicks: 0,
            shares: 0,
            comments: 0,
            impressions: 0
        },
        perPlatform: {}
    };

    for (const post of posts) {
        const data = getAnalytics(post.id);
        if (data) {
            campaignAnalytics.perPlatform[post.platform] = data.stats;
            for (const key of Object.keys(campaignAnalytics.total)) {
                campaignAnalytics.total[key] += data.stats[key] || 0;
            }
        }
    }

    return campaignAnalytics;
}

function clearAnalytics(postId) {
    if (analytics[postId]) {
        delete analytics[postId];
        return true;
    }
    return false;
}

// Mock analytics from fake platform (simulate webhook)
function ingestPlatformAnalytics(postId, platformData) {
    const { likes, clicks, shares, comments, impressions } = platformData;
    if (likes) trackEngagement(postId, 'like', { count: likes });
    if (clicks) trackEngagement(postId, 'click', { count: clicks });
    if (shares) trackEngagement(postId, 'share', { count: shares });
    if (comments) trackEngagement(postId, 'comment', { count: comments });
    if (impressions) trackEngagement(postId, 'impression', { count: impressions });
    return getAnalytics(postId);
}

module.exports = {
    trackEngagement,
    getAnalytics,
    getCampaignAnalytics,
    clearAnalytics,
    ingestPlatformAnalytics
};
