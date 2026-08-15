const { v4: uuidv4 } = require('uuid');
const { storeToken } = require('../services/tokenService');
const { initDatabase, query } = require('../config/database');

async function seed() {
    console.log('🌱 Seeding database...');

    // Initialize database
    await initDatabase();

    // Seed tokens for test tenant
    const tenantId = 'test-tenant-1';
    const platforms = ['instagram', 'x', 'linkedin'];

    for (const platform of platforms) {
        storeToken({
            tenantId,
            platform,
            token: 'test-token-123',
            refreshToken: 'test-refresh-456'
        });
        console.log(`  ✅ Token stored for ${platform}`);
    }

    console.log('✅ Seed complete!');
    process.exit(0);
}

seed().catch(console.error);
