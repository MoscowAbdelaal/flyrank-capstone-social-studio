const { encrypt, decrypt } = require('../utils/encryption');

describe('Encryption', () => {
    const testKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

    test('encrypts and decrypts text', () => {
        const original = 'test-token-123';
        const encrypted = encrypt(original, testKey);
        const decrypted = decrypt(encrypted, testKey);

        expect(decrypted).toBe(original);
        expect(encrypted.encrypted).not.toBe(original);
        expect(encrypted.iv).toBeDefined();
        expect(encrypted.authTag).toBeDefined();
    });

    test('different inputs produce different outputs', () => {
        const text1 = 'token-1';
        const text2 = 'token-2';

        const encrypted1 = encrypt(text1, testKey);
        const encrypted2 = encrypt(text2, testKey);

        expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted);
    });

    test('same input produces different outputs (due to IV)', () => {
        const text = 'same-token';

        const encrypted1 = encrypt(text, testKey);
        const encrypted2 = encrypt(text, testKey);

        expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted);
        expect(decrypt(encrypted1, testKey)).toBe(text);
        expect(decrypt(encrypted2, testKey)).toBe(text);
    });
});
