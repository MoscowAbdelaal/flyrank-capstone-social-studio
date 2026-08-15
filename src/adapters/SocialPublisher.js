/**
 * SocialPublisher Interface
 * All platform adapters must implement this interface
 */
class SocialPublisher {
    /**
     * Get platform name
     * @returns {string}
     */
    get platform() {
        throw new Error('platform getter must be implemented');
    }

    /**
     * Publish a post
     * @param {Object} params - Publish parameters
     * @param {string} params.content - Post content
     * @param {string} params.imageUrl - Image URL (optional)
     * @param {string} params.idempotencyKey - Unique idempotency key
     * @param {string} params.token - OAuth token
     * @param {string} params.refreshToken - OAuth refresh token (optional)
     * @returns {Promise<PublishResult>}
     */
    async publish(params) {
        throw new Error('publish() must be implemented');
    }

    /**
     * Get post status
     * @param {string} postId - External post ID
     * @param {string} token - OAuth token
     * @returns {Promise<PostStatus>}
     */
    async getStatus(postId, token) {
        throw new Error('getStatus() must be implemented');
    }

    /**
     * Validate a token
     * @param {string} token - OAuth token to validate
     * @returns {Promise<boolean>}
     */
    async validateToken(token) {
        throw new Error('validateToken() must be implemented');
    }

    /**
     * Refresh an expired token
     * @param {string} refreshToken - Refresh token
     * @returns {Promise<TokenResult>}
     */
    async refreshToken(refreshToken) {
        throw new Error('refreshToken() must be implemented');
    }
}

/**
 * @typedef {Object} PublishResult
 * @property {string} externalId - Platform's ID for the post
 * @property {string} url - URL to the published post
 * @property {string} status - 'published' or 'failed'
 * @property {string} [error] - Error message if failed
 */

/**
 * @typedef {Object} PostStatus
 * @property {string} externalId - Platform's ID for the post
 * @property {string} status - 'queued', 'published', or 'failed'
 * @property {string} [publishedAt] - ISO timestamp
 */

/**
 * @typedef {Object} TokenResult
 * @property {string} accessToken - New access token
 * @property {string} [refreshToken] - New refresh token
 * @property {number} expiresIn - Seconds until expiry
 */

module.exports = SocialPublisher;
