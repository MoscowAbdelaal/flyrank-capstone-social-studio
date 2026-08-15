const { generateVariants, generatePlaceholder } = require('./imageService');
const { generateAllCaptions } = require('./captionService');
const { generateABCaptions } = require('./abCaptionService');
const { logCost, estimateCampaignCost } = require('./costService');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

async function generateCampaignContent({ campaignId, title, excerpt, url, sourceImagePath, tone = 'casual', baseUrl = '', tenantId = 'default' }) {
    console.log(`📝 Generating content for campaign: ${campaignId}`);

    // Estimate cost first
    const costEstimate = estimateCampaignCost(3, true);
    console.log(`  💰 Estimated cost: $${costEstimate.total.toFixed(6)}`);

    // 1. Generate captions
    console.log('  📝 Generating captions...');
    const captions = generateAllCaptions({ title, excerpt, url, tone });

    // Log caption cost
    for (const [platform, caption] of Object.entries(captions)) {
        const tokens = Math.ceil(caption.length / 4);
        const cost = (tokens / 1000) * 0.0002; // Simulated cost
        await logCost({
            service: 'ai',
            operation: 'caption_generation',
            tokensUsed: tokens,
            cost: cost,
            metadata: { platform, campaignId }
        });
    }

    // 2. Generate A/B captions
    console.log('  🔬 Generating A/B captions...');
    const abCaptions = {};
    const platforms = ['instagram', 'x', 'linkedin'];
    for (const platform of platforms) {
        abCaptions[platform] = generateABCaptions({
            title,
            excerpt,
            url,
            platform,
            postId: campaignId
        });
    }

    // 3. Generate image variants
    console.log('  🖼️ Generating image variants...');
    let variants = null;
    let imageError = null;

    try {
        let imagePath = sourceImagePath;
        if (!imagePath || !fs.existsSync(imagePath)) {
            console.log('  📦 No source image provided, generating placeholder...');
            imagePath = await generatePlaceholder(title);
        }

        variants = await generateVariants(imagePath, campaignId, baseUrl, tenantId);
        
        // Log image generation cost
        const imageCost = Object.keys(variants).length * 0.001;
        await logCost({
            service: 'ai',
            operation: 'image_variant_generation',
            tokensUsed: 0,
            cost: imageCost,
            metadata: { campaignId, platforms: Object.keys(variants) }
        });
    } catch (error) {
        console.error('  ❌ Image generation failed:', error.message);
        imageError = error.message;
    }

    const result = {
        campaignId,
        title,
        excerpt,
        url,
        tone,
        captions,
        abCaptions,
        variants,
        imageError,
        costEstimate,
        generatedAt: new Date().toISOString()
    };

    console.log(`✅ Content generation complete for campaign: ${campaignId}`);
    return result;
}

module.exports = {
    generateCampaignContent
};
