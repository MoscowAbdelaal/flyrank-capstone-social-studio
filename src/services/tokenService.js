const { encrypt, decrypt, getEncryptionKey } = require('../utils/encryption');
const { v4: uuidv4 } = require('uuid');

getEncryptionKey();

let tokens = {};

function storeToken({ tenantId, platform, token, refreshToken }) {
    const id = uuidv4();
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

function getToken(tenantId, platform) {
    const token = Object.values(tokens).find(
        t => t.tenantId === tenantId && t.platform === platform
    );
    return token || null;
}

function getAllTokens() {
    return Object.values(tokens);
}

function deleteToken(tenantId, platform) {
    const token = getToken(tenantId, platform);
    if (token) {
        delete tokens[token.id];
        return true;
    }
    return false;
}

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

function getTokens(tenantId) {
    return Object.values(tokens).filter(t => t.tenantId === tenantId);
}

module.exports = {
    storeToken,
    getToken,
    deleteToken,
    decryptToken,
    getTokens,
    getAllTokens
};
