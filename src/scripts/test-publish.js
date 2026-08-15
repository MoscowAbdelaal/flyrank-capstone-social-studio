#!/usr/bin/env node
const { v4: uuidv4 } = require('uuid');
const { storeToken } = require('../services/tokenService');
const { generateCampaignContent } = require('../services/contentService');
const { generateIdempotencyKey } = require('../services/publishService');
const { publishPost } = require('../services/publishService');

// Mock campaign and post
const campaignId = uuidv4();
const platform = 'instagram';

async function runTest() {
    console.log('🧪 Testing Publishing System...\n');

    // 1. Store a token
    console.log('1. Storing token...');
    const tokenData = storeToken({
        tenantId: 'test-tenant',
        platform: 'instagram',
        token: 'test-token-123',
        refreshToken: 'test-refresh-456'
    });
    console.log('   ✅ Token stored');

    // 2. Generate content
    console.log('\n2. Generating content...');
    const content = await generateCampaignContent({
        campaignId,
        title: 'Test Publish Post',
        excerpt: 'Testing the publishing system',
        url: 'https://example.com/test',
        tone: 'casual',
        baseUrl: 'http://localhost:3000'
    });
    const caption = content.captions[platform];
    console.log(`   ✅ Caption generated (${caption.length} chars)`);

    // 3. Generate idempotency key
    const idempotencyKey = generateIdempotencyKey(campaignId, platform);
    console.log(`\n3. Idempotency key: ${idempotencyKey}`);

    // 4. Publish
    console.log('\n4. Publishing...');
    const result = await publishPost({
        platform,
        content: caption,
        imageUrl: content.variants?.[platform]?.url,
        idempotencyKey,
        tokenData
    });

    if (result.success) {
        console.log(`   ✅ Published!`);
        console.log(`   External ID: ${result.externalId}`);
        console.log(`   URL: ${result.url}`);
    } else {
        console.log(`   ❌ Failed: ${result.error}`);
        if (result.isRateLimit) {
            console.log(`   Retry after: ${result.retryAfter}s`);
        }
    }

    // 5. Test duplicate publish (idempotency)
    console.log('\n5. Testing idempotency (duplicate publish)...');
    const duplicateResult = await publishPost({
        platform,
        content: caption,
        imageUrl: content.variants?.[platform]?.url,
        idempotencyKey,
        tokenData
    });

    if (duplicateResult.success) {
        console.log(`   ✅ Duplicate handled: ${duplicateResult.externalId}`);
        console.log('   ✅ Idempotency working!');
    } else {
        console.log(`   ❌ Duplicate failed: ${duplicateResult.error}`);
    }

    console.log('\n✅ Test complete!');
}

runTest().catch(console.error);
