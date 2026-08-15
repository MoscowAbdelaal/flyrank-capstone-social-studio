const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

// Get or generate encryption key (must be 32 bytes for AES-256)
function getEncryptionKey() {
    let key = process.env.ENCRYPTION_KEY;
    if (!key) {
        // Generate a 32-byte (64 hex chars) key
        // For AES-256, we need exactly 32 bytes
        const buffer = crypto.randomBytes(32);
        key = buffer.toString('hex');
        console.warn('⚠️ ENCRYPTION_KEY not set. Using generated key for development.');
        console.warn(`   Add to .env: ENCRYPTION_KEY=${key}`);
        process.env.ENCRYPTION_KEY = key;
    }
    // Ensure key is 32 bytes (64 hex chars)
    if (key.length !== 64) {
        // Pad or truncate to 64 hex chars (32 bytes)
        if (key.length < 64) {
            key = key.padEnd(64, '0');
        } else {
            key = key.slice(0, 64);
        }
        process.env.ENCRYPTION_KEY = key;
    }
    return key;
}

/**
 * Encrypt data with AES-256-GCM
 * @param {string} text - Plain text to encrypt
 * @param {string} key - 32-byte encryption key (optional, uses ENCRYPTION_KEY from env)
 * @returns {Object} - { encrypted, iv, authTag }
 */
function encrypt(text, key) {
    const encryptionKey = key || getEncryptionKey();
    // Convert hex key to Buffer (32 bytes)
    const keyBuffer = Buffer.from(encryptionKey, 'hex');
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, keyBuffer, iv);

    let encrypted = cipher.update(text, 'utf-8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    return {
        encrypted,
        iv: iv.toString('hex'),
        authTag: authTag.toString('hex')
    };
}

/**
 * Decrypt data with AES-256-GCM
 * @param {Object} params - { encrypted, iv, authTag }
 * @param {string} key - 32-byte encryption key (optional, uses ENCRYPTION_KEY from env)
 * @returns {string} - Decrypted plain text
 */
function decrypt({ encrypted, iv, authTag }, key) {
    const encryptionKey = key || getEncryptionKey();
    const keyBuffer = Buffer.from(encryptionKey, 'hex');
    const decipher = crypto.createDecipheriv(
        ALGORITHM,
        keyBuffer,
        Buffer.from(iv, 'hex')
    );

    decipher.setAuthTag(Buffer.from(authTag, 'hex'));

    let decrypted = decipher.update(encrypted, 'hex', 'utf-8');
    decrypted += decipher.final('utf-8');

    return decrypted;
}

/**
 * Generate a random 32-byte (64 hex chars) encryption key
 * @returns {string} - Random key (64 hex chars)
 */
function generateKey() {
    return crypto.randomBytes(32).toString('hex');
}

/**
 * Hash a token for idempotency (not encryption)
 * @param {string} token - Token to hash
 * @returns {string} - SHA-256 hash
 */
function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = {
    encrypt,
    decrypt,
    generateKey,
    hashToken,
    getEncryptionKey
};
