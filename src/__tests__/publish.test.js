const { storeToken, getToken } = require('../services/tokenService');
const { generateIdempotencyKey } = require('../services/publishService');

describe('Publishing System', () => {
    test('token is stored and retrieved', () => {
        const tokenData = storeToken({
            tenantId: 'test-tenant',
            platform: 'instagram',
            token: 'test-token-123',
            refreshToken: 'test-refresh-456'
        });

        const retrieved = getToken('test-tenant', 'instagram');
        expect(retrieved).toBeDefined();
        expect(retrieved.platform).toBe('instagram');
    });

    test('idempotency key format is correct', () => {
        const key = generateIdempotencyKey('campaign-123', 'instagram');
        expect(key).toMatch(/^campaign-123:instagram:[0-9a-f-]+$/);
    });

    test('tokens are isolated per tenant', () => {
        storeToken({
            tenantId: 'tenant-a',
            platform: 'instagram',
            token: 'token-a'
        });

        storeToken({
            tenantId: 'tenant-b',
            platform: 'instagram',
            token: 'token-b'
        });

        const tokenA = getToken('tenant-a', 'instagram');
        const tokenB = getToken('tenant-b', 'instagram');

        expect(tokenA).toBeDefined();
        expect(tokenB).toBeDefined();
        expect(tokenA).not.toBe(tokenB);
    });
});
