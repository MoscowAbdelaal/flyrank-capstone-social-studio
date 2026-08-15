const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USER || 'social',
    password: process.env.DB_PASSWORD || 'social123',
    database: process.env.DB_NAME || 'social_studio',
});

// Initialize database tables
async function initDatabase() {
    const client = await pool.connect();
    try {
        // Create campaigns table
        await client.query(`
            CREATE TABLE IF NOT EXISTS campaigns (
                id UUID PRIMARY KEY,
                tenant_id VARCHAR(255) NOT NULL,
                title VARCHAR(255) NOT NULL,
                excerpt TEXT,
                url VARCHAR(512) NOT NULL,
                status VARCHAR(50) DEFAULT 'draft',
                scheduled_for TIMESTAMP,
                published_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create posts table
        await client.query(`
            CREATE TABLE IF NOT EXISTS posts (
                id UUID PRIMARY KEY,
                campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
                platform VARCHAR(50) NOT NULL,
                content TEXT NOT NULL,
                image_url VARCHAR(512),
                image_variant JSONB,
                idempotency_key VARCHAR(255) UNIQUE NOT NULL,
                external_id VARCHAR(255),
                status VARCHAR(50) DEFAULT 'queued',
                retry_count INTEGER DEFAULT 0,
                error_message TEXT,
                published_at TIMESTAMP,
                webhook_received_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create tokens table
        await client.query(`
            CREATE TABLE IF NOT EXISTS tokens (
                id UUID PRIMARY KEY,
                tenant_id VARCHAR(255) NOT NULL,
                platform VARCHAR(50) NOT NULL,
                encrypted_token TEXT NOT NULL,
                iv VARCHAR(64) NOT NULL,
                auth_tag VARCHAR(128) NOT NULL,
                refresh_token TEXT,
                refresh_iv VARCHAR(64),
                refresh_auth_tag VARCHAR(128),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(tenant_id, platform)
            )
        `);

        // Create approvals table
        await client.query(`
            CREATE TABLE IF NOT EXISTS approvals (
                id UUID PRIMARY KEY,
                campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
                requested_by VARCHAR(255) NOT NULL,
                status VARCHAR(50) DEFAULT 'pending_approval',
                requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                reviewed_by VARCHAR(255),
                reviewed_at TIMESTAMP,
                comments TEXT
            )
        `);

        // Create analytics table
        await client.query(`
            CREATE TABLE IF NOT EXISTS analytics (
                id UUID PRIMARY KEY,
                post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
                event_type VARCHAR(50) NOT NULL,
                data JSONB,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create cost_logs table
        await client.query(`
            CREATE TABLE IF NOT EXISTS cost_logs (
                id UUID PRIMARY KEY,
                service VARCHAR(50) NOT NULL,
                operation VARCHAR(50) NOT NULL,
                tokens_used INTEGER DEFAULT 0,
                cost DECIMAL(10, 6) DEFAULT 0,
                metadata JSONB,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        console.log('✅ Database tables created');
    } finally {
        client.release();
    }
}

async function query(text, params) {
    try {
        const result = await pool.query(text, params);
        return result;
    } catch (error) {
        console.error('Database query error:', error);
        throw error;
    }
}

module.exports = {
    pool,
    query,
    initDatabase
};
