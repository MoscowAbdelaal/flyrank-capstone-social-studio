#!/usr/bin/env node
const { generateCampaignContent } = require('../services/contentService');
const fs = require('fs');
const path = require('path');

// Create a sample blog post
const samplePost = {
    campaignId: 'test-campaign-1',
    title: '10 Best Practices for Building Social Media Campaigns',
    excerpt: 'Learn the proven strategies for creating engaging social media campaigns that drive real results. From image selection to caption writing, master the art of social publishing.',
    url: 'https://example.com/blog/social-media-best-practices',
    tone: 'casual'
};

// Check for a test image
const testImagePath = path.join(__dirname, '../../images/test-image.svg');

async function runTest() {
    console.log('🧪 Testing Content Generation...\n');

    const result = await generateCampaignContent({
        ...samplePost,
        sourceImagePath: fs.existsSync(testImagePath) ? testImagePath : null,
        baseUrl: 'http://localhost:3000'
    });

    console.log('\n📊 Results:');
    console.log(`  Campaign: ${result.campaignId}`);
    console.log(`  Title: ${result.title}`);
    console.log(`  Tone: ${result.tone}`);
    console.log(`  Generated at: ${result.generatedAt}`);

    console.log('\n📝 Captions:');
    for (const [platform, caption] of Object.entries(result.captions)) {
        console.log(`\n  [${platform.toUpperCase()}] (${caption.length} chars):`);
        console.log(`  ${caption}`);
    }

    console.log('\n🖼️ Image Variants:');
    if (result.variants) {
        for (const [platform, variant] of Object.entries(result.variants)) {
            console.log(`  ${platform}: ${variant.width}x${variant.height} (${variant.aspectRatio})`);
            console.log(`    ${variant.url}`);
        }
    } else {
        console.log('  ⚠️ No variants generated');
    }

    if (result.imageError) {
        console.log(`  ❌ Error: ${result.imageError}`);
    }

    console.log('\n✅ Test complete!');
}

runTest().catch(console.error);
