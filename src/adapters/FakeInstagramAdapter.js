const SocialPublisher = require('./SocialPublisher');
const axios = require('axios');

const FAKE_PLATFORM_URL = process.env.FAKE_PLATFORM_URL || 'http://localhost:3001';

/**
 * Fake Instagram Adapter
 * Publishes to the provided fake platform server
 */
class FakeInstagramAdapter extends SocialPublisher {
    constructor() {
        super();
        this._platform = 'instagram';
        this.baseUrl = FAKE_PLATFORM_URL;
    }

    get platform() {
        return this._platform;
    }

    /**
     * Publish a post to fake Instagram
     */
    async publish({ content, imageUrl, idempotencyKey, token, refreshToken }) {
        try {
            const response = await axios.post(
                `${this.baseUrl}/api/publish`,
                {
                    platform: this._platform,
                    content,
                    imageUrl,
                    idempotencyKey,
                    token,
                    refreshToken
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    timeout: 30000
                }
            );

            if (response.status === 200 || response.status === 201) {
                return {
                    externalId: response.data.externalId || response.data.id,
                    url: response.data.url || `${this.baseUrl}/posts/${response.data.id}`,
                    status: 'published'
                };
            }

            // Handle rate limiting
            if (response.status === 429) {
                const retryAfter = parseInt(response.headers['retry-after']) || 30;
                throw new Error(`Rate limited. Retry after ${retryAfter}s`);
            }

            throw new Error(`Unexpected status: ${response.status}`);
        } catch (error) {
            if (error.response) {
                // Rate limiting
                if (error.response.status === 429) {
                    const retryAfter = parseInt(error.response.headers['retry-after']) || 30;
                    throw new Error(`Rate limited. Retry after ${retryAfter}s`);
                }

                // Idempotency - duplicate request
                if (error.response.status === 409) {
                    // Return the existing result
                    return {
                        externalId: error.response.data.externalId || 'existing-post',
                        url: error.response.data.url || '',
                        status: 'published'
                    };
                }

                throw new Error(`Publish failed: ${error.response.data?.error || error.response.status}`);
            }
            throw error;
        }
    }

    /**
     * Get post status from fake Instagram
     */
    async getStatus(postId, token) {
        try {
            const response = await axios.get(
                `${this.baseUrl}/api/posts/${postId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            return {
                externalId: response.data.id,
                status: response.data.status || 'published',
                publishedAt: response.data.publishedAt
            };
        } catch (error) {
            if (error.response && error.response.status === 404) {
                throw new Error(`Post not found: ${postId}`);
            }
            throw error;
        }
    }

    /**
     * Validate token against fake platform
     */
    async validateToken(token) {
        try {
            const response = await axios.get(
                `${this.baseUrl}/api/validate`,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }
            );
            return response.status === 200;
        } catch (error) {
            return false;
        }
    }

    /**
     * Refresh token
     */
    async refreshToken(refreshToken) {
        try {
            const response = await axios.post(
                `${this.baseUrl}/api/refresh`,
                { refreshToken }
            );

            return {
                accessToken: response.data.accessToken,
                refreshToken: response.data.refreshToken || refreshToken,
                expiresIn: response.data.expiresIn || 3600
            };
        } catch (error) {
            throw new Error(`Token refresh failed: ${error.message}`);
        }
    }
}

module.exports = FakeInstagramAdapter;
