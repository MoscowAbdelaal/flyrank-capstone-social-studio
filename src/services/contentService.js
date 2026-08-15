const { generateVariants, generatePlaceholder } = require('./imageService');
const { generateAllCaptions } = require('./captionService');
const { generateABCaptions } = require('./abCaptionService');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

async function generateCampaignContent({ campaignId, title, excerpt, url, sourceImagePath, tone = 'casual', baseUrl = '', tenantId = 'default' }) {
    console.log(`📝 Generating content for campaign: ${campaignId}`);

    // 1. Generate captions
    console.log('  📝 Generating captions...');
    const captions = generateAllCaptions({ title, excerpt, url, tone });

    // 2. Generate A/B captions (for experimentation)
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
        generatedAt: new Date().toISOString()
    };

    console.log(`✅ Content generation complete for campaign: ${campaignId}`);
    return result;
}

module.exports = {
    generateCampaignContent
};
