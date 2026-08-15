const { generateVariants, generatePlaceholder } = require('./imageService');
const { generateAllCaptions } = require('./captionService');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

/**
 * Generate all content for a campaign
 * @param {Object} params - Content generation parameters
 * @param {string} params.campaignId - Campaign ID
 * @param {string} params.title - Blog post title
 * @param {string} params.excerpt - Blog post excerpt
 * @param {string} params.url - Blog post URL
 * @param {string} params.sourceImagePath - Path to source image
 * @param {string} params.tone - Brand tone
 * @param {string} params.baseUrl - Base URL for generated images
 * @returns {Promise<Object>} - Generated content
 */
async function generateCampaignContent({ campaignId, title, excerpt, url, sourceImagePath, tone = 'casual', baseUrl = '' }) {
    console.log(`📝 Generating content for campaign: ${campaignId}`);

    // 1. Generate captions
    console.log('  📝 Generating captions...');
    const captions = generateAllCaptions({ title, excerpt, url, tone });

    // 2. Generate image variants
    console.log('  🖼️ Generating image variants...');
    let variants = null;
    let imageError = null;

    try {
        // If no source image, generate a placeholder
        let imagePath = sourceImagePath;
        if (!imagePath || !fs.existsSync(imagePath)) {
            console.log('  📦 No source image provided, generating placeholder...');
            imagePath = await generatePlaceholder(title);
        }

        variants = await generateVariants(imagePath, campaignId, baseUrl);
    } catch (error) {
        console.error('  ❌ Image generation failed:', error.message);
        imageError = error.message;
        // Continue without images — content generation should not fail entirely
    }

    // 3. Build the result
    const result = {
        campaignId,
        title,
        excerpt,
        url,
        tone,
        captions,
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
