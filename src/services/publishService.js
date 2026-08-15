const { v4: uuidv4 } = require('uuid');
const { decrypt, getEncryptionKey } = require('../utils/encryption');
const FakeInstagramAdapter = require('../adapters/FakeInstagramAdapter');
const FakeXAdapter = require('../adapters/FakeXAdapter');

// Ensure encryption key is available
getEncryptionKey();

// Adapter registry
const adapters = {};

function registerAdapter(adapter) {
    adapters[adapter.platform] = adapter;
    console.log(`✅ Registered adapter: ${adapter.platform}`);
}

// Register default adapters
registerAdapter(new FakeInstagramAdapter());
registerAdapter(new FakeXAdapter());

/**
 * Get an adapter for a platform
 * @param {string} platform - Platform name
 * @returns {SocialPublisher} - Adapter instance
 */
function getAdapter(platform) {
    const adapter = adapters[platform];
    if (!adapter) {
        throw new Error(`No adapter found for platform: ${platform}`);
    }
    return adapter;
}

/**
 * Publish a post using the appropriate adapter
 * @param {Object} params - Publish parameters
 * @param {string} params.platform - Platform name
 * @param {string} params.content - Post content
 * @param {string} params.imageUrl - Image URL (optional)
 * @param {string} params.idempotencyKey - Unique idempotency key
 * @param {Object} params.tokenData - Encrypted token data
 * @returns {Promise<Object>} - Publish result with status
 */
async function publishPost({ platform, content, imageUrl, idempotencyKey, tokenData }) {
    const adapter = getAdapter(platform);

    // Decrypt the token
    let token;
    try {
        token = decrypt({
            encrypted: tokenData.encryptedToken,
            iv: tokenData.iv,
            authTag: tokenData.authTag
        });
    } catch (error) {
        throw new Error(`Failed to decrypt token: ${error.message}`);
    }

    // Decrypt refresh token if available
    let refreshToken = null;
    if (tokenData.refreshToken) {
        try {
            refreshToken = decrypt({
                encrypted: tokenData.refreshToken,
                iv: tokenData.refreshIv,
                authTag: tokenData.refreshAuthTag
            });
        } catch (error) {
            console.warn('Failed to decrypt refresh token:', error.message);
        }
    }

    try {
        const result = await adapter.publish({
            content,
            imageUrl,
            idempotencyKey,
            token,
            refreshToken
        });

        return {
            success: true,
            externalId: result.externalId,
            url: result.url,
            status: result.status
        };
    } catch (error) {
        // Check if this is a rate limit error
        const isRateLimit = error.message.includes('Rate limited');
        const retryAfter = isRateLimit ? parseInt(error.message.match(/\d+/)?.[0] || 30) : null;

        return {
            success: false,
            error: error.message,
            isRateLimit,
            retryAfter,
            status: 'failed'
        };
    }
}

/**
 * Get post status
 * @param {string} platform - Platform name
 * @param {string} externalId - External post ID
 * @param {Object} tokenData - Encrypted token data
 * @returns {Promise<Object>} - Post status
 */
async function getPostStatus(platform, externalId, tokenData) {
    const adapter = getAdapter(platform);

    let token;
    try {
        token = decrypt({
            encrypted: tokenData.encryptedToken,
            iv: tokenData.iv,
            authTag: tokenData.authTag
        });
    } catch (error) {
        throw new Error(`Failed to decrypt token: ${error.message}`);
    }

    return await adapter.getStatus(externalId, token);
}

/**
 * Generate a new idempotency key
 * @param {string} campaignId - Campaign ID
 * @param {string} platform - Platform name
 * @returns {string} - Idempotency key
 */
function generateIdempotencyKey(campaignId, platform) {
    return `${campaignId}:${platform}:${uuidv4()}`;
}

/**
 * Get all registered platforms
 * @returns {string[]} - List of platform names
 */
function getPlatforms() {
    return Object.keys(adapters);
}

module.exports = {
    getAdapter,
    publishPost,
    getPostStatus,
    generateIdempotencyKey,
    getPlatforms,
    registerAdapter
};
