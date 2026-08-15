const { generateCampaignContent } = require('../services/contentService');
const { getPlatformSpecs, PLATFORM_SPECS } = require('../services/imageService');
const { PLATFORM_RULES } = require('../services/captionService');

describe('Content Generation', () => {
    test('generates captions for all platforms', async () => {
        const result = await generateCampaignContent({
            campaignId: 'test-123',
            title: 'Test Post',
            excerpt: 'This is a test excerpt',
            url: 'https://example.com/test',
            tone: 'casual',
            baseUrl: 'http://localhost:3000'
        });

        expect(result.captions).toHaveProperty('instagram');
        expect(result.captions).toHaveProperty('x');
        expect(result.captions).toHaveProperty('linkedin');
    });

    test('Instagram caption contains hashtags', async () => {
        const result = await generateCampaignContent({
            campaignId: 'test-123',
            title: 'Test Post',
            excerpt: 'Test excerpt',
            url: 'https://example.com/test',
            tone: 'casual',
            baseUrl: 'http://localhost:3000'
        });

        expect(result.captions.instagram).toContain('#');
        expect(result.captions.instagram.length).toBeLessThanOrEqual(PLATFORM_RULES.instagram.maxLength);
    });

    test('X caption is under 280 characters', async () => {
        const result = await generateCampaignContent({
            campaignId: 'test-123',
            title: 'Test Post',
            excerpt: 'Test excerpt',
            url: 'https://example.com/test',
            tone: 'casual',
            baseUrl: 'http://localhost:3000'
        });

        expect(result.captions.x.length).toBeLessThanOrEqual(PLATFORM_RULES.x.maxLength);
    });

    test('image variants have correct dimensions', async () => {
        const result = await generateCampaignContent({
            campaignId: 'test-123',
            title: 'Test Post',
            excerpt: 'Test excerpt',
            url: 'https://example.com/test',
            tone: 'casual',
            baseUrl: 'http://localhost:3000'
        });

        // Check if variants exist
        expect(result.variants).toBeDefined();
        expect(result.variants).not.toBeNull();

        // Use PLATFORM_SPECS directly instead of getPlatformSpecs()
        const specs = PLATFORM_SPECS;
        expect(result.variants.instagram.width).toBe(specs.instagram.width);
        expect(result.variants.instagram.height).toBe(specs.instagram.height);
        expect(result.variants.x.width).toBe(specs.x.width);
        expect(result.variants.x.height).toBe(specs.x.height);
    });
});
