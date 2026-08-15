const { encrypt, decrypt, getEncryptionKey } = require('../utils/encryption');
const { v4: uuidv4 } = require('uuid');

// Ensure encryption key is available
getEncryptionKey();

// In-memory token store (will be replaced with DB later)
let tokens = {};

/**
 * Store a token for a platform
 * @param {Object} params - Token storage parameters
 * @param {string} params.tenantId - Tenant ID
 * @param {string} params.platform - Platform name
 * @param {string} params.token - Access token
 * @param {string} params.refreshToken - Refresh token (optional)
 * @returns {Object} - Stored token data
 */
function storeToken({ tenantId, platform, token, refreshToken }) {
    const id = uuidv4();

    // Encrypt the token
    const encrypted = encrypt(token);

    let encryptedRefresh = null;
    if (refreshToken) {
        encryptedRefresh = encrypt(refreshToken);
    }

    const tokenData = {
        id,
        tenantId,
        platform,
        encryptedToken: encrypted.encrypted,
        iv: encrypted.iv,
        authTag: encrypted.authTag,
        refreshToken: encryptedRefresh ? encryptedRefresh.encrypted : null,
        refreshIv: encryptedRefresh ? encryptedRefresh.iv : null,
        refreshAuthTag: encryptedRefresh ? encryptedRefresh.authTag : null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    tokens[id] = tokenData;
    return tokenData;
}

/**
 * Get a token for a platform
 * @param {string} tenantId - Tenant ID
 * @param {string} platform - Platform name
 * @returns {Object|null} - Token data or null
 */
function getToken(tenantId, platform) {
    const token = Object.values(tokens).find(
        t => t.tenantId === tenantId && t.platform === platform
    );
    return token || null;
}

/**
 * Delete a token
 * @param {string} tenantId - Tenant ID
 * @param {string} platform - Platform name
 * @returns {boolean} - True if deleted
 */
function deleteToken(tenantId, platform) {
    const token = getToken(tenantId, platform);
    if (token) {
        delete tokens[token.id];
        return true;
    }
    return false;
}

/**
 * Decrypt a stored token
 * @param {Object} tokenData - Stored token data
 * @returns {Object} - { token, refreshToken }
 */
function decryptToken(tokenData) {
    const token = decrypt({
        encrypted: tokenData.encryptedToken,
        iv: tokenData.iv,
        authTag: tokenData.authTag
    });

    let refreshToken = null;
    if (tokenData.refreshToken) {
        refreshToken = decrypt({
            encrypted: tokenData.refreshToken,
            iv: tokenData.refreshIv,
            authTag: tokenData.refreshAuthTag
        });
    }

    return { token, refreshToken };
}

/**
 * Get all tokens for a tenant
 * @param {string} tenantId - Tenant ID
 * @returns {Object[]} - Array of token data
 */
function getTokens(tenantId) {
    return Object.values(tokens).filter(t => t.tenantId === tenantId);
}

module.exports = {
    storeToken,
    getToken,
    deleteToken,
    decryptToken,
    getTokens
};
