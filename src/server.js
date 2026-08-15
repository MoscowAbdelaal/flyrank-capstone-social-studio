const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static images
app.use('/images', express.static(path.join(__dirname, '../images')));

// Routes
const campaignRoutes = require('./routes/campaigns');
const { router: webhookRoutes, setPostsRef } = require('./routes/webhooks');

// Share posts reference with webhooks
setPostsRef(campaignRoutes.__posts);

app.use('/campaigns', campaignRoutes);
app.use('/webhook', webhookRoutes);

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🚀 Social Studio running at http://localhost:${PORT}`);
    console.log(`📚 Health check: http://localhost:${PORT}/health`);
    console.log(`📡 Webhook endpoint: http://localhost:${PORT}/webhook/delivery`);
    console.log(`\n📋 Endpoints:`);
    console.log(`  POST   /campaigns               - Create a campaign`);
    console.log(`  GET    /campaigns               - List campaigns`);
    console.log(`  GET    /campaigns/:id           - Get campaign`);
    console.log(`  GET    /campaigns/:id/posts     - Get campaign posts`);
    console.log(`  POST   /campaigns/:id/publish   - Publish a campaign`);
    console.log(`  POST   /tokens                  - Store OAuth token`);
    console.log(`  GET    /tokens                  - List tokens`);
    console.log(`  GET    /platforms               - Get platform specs`);
    console.log(`  POST   /webhook/delivery        - Delivery webhook`);
    console.log(`  GET    /health                  - Health check`);
});

module.exports = app;
