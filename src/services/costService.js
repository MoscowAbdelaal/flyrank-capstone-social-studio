const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');

// AI pricing constants (simulated)
const PRICING = {
    // Simulated AI costs for different operations
    caption_generation: {
        input_tokens: 100,
        output_tokens: 50,
        cost_per_1k_input: 0.0001,  // $0.0001 per 1K tokens
        cost_per_1k_output: 0.0002, // $0.0002 per 1K tokens
    },
    image_generation: {
        cost_per_call: 0.001, // $0.001 per image
    },
    embedding: {
        cost_per_1k_tokens: 0.00005,
    }
};

// In-memory cache for costs (will be stored in DB)
let costLogs = [];

function calculateCaptionCost(platforms, charCount) {
    const tokens = Math.ceil(charCount / 4); // Approximate: 4 chars ≈ 1 token
    const pricing = PRICING.caption_generation;
    const cost = (tokens / 1000) * pricing.cost_per_1k_input + 
                 (tokens / 1000) * pricing.cost_per_1k_output;
    return { tokens, cost };
}

function calculateImageCost(numVariants) {
    return {
        calls: numVariants,
        cost: numVariants * PRICING.image_generation.cost_per_call
    };
}

async function logCost({ service, operation, tokensUsed = 0, cost = 0, metadata = {} }) {
    const id = uuidv4();
    const entry = {
        id,
        service,
        operation,
        tokens_used: tokensUsed,
        cost,
        metadata,
        created_at: new Date().toISOString()
    };

    costLogs.push(entry);

    // Try to save to DB if available
    try {
        await query(
            `INSERT INTO cost_logs (id, service, operation, tokens_used, cost, metadata, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [id, service, operation, tokensUsed, cost, JSON.stringify(metadata), entry.created_at]
        );
    } catch (error) {
        console.warn('Could not save cost log to DB:', error.message);
    }

    console.log(`💰 COST: ${service} | ${operation} | $${cost.toFixed(6)} | ${tokensUsed} tokens`);
    return entry;
}

function getTotalCost() {
    return costLogs.reduce((sum, log) => sum + log.cost, 0);
}

function getCostLogs(limit = 100) {
    return costLogs.slice(-limit);
}

function getCostSummary() {
    const summary = {
        total_cost: 0,
        by_service: {},
        total_tokens: 0,
        calls: costLogs.length
    };

    for (const log of costLogs) {
        summary.total_cost += log.cost;
        summary.total_tokens += log.tokens_used || 0;
        if (!summary.by_service[log.service]) {
            summary.by_service[log.service] = { cost: 0, calls: 0 };
        }
        summary.by_service[log.service].cost += log.cost;
        summary.by_service[log.service].calls += 1;
    }

    return summary;
}

// Estimate cost for a campaign before running
function estimateCampaignCost(numPlatforms = 3, hasImages = true) {
    const captionCost = calculateCaptionCost(numPlatforms, 500);
    const imageCost = hasImages ? calculateImageCost(numPlatforms) : { calls: 0, cost: 0 };
    
    return {
        caption: captionCost,
        images: imageCost,
        total: captionCost.cost + imageCost.cost,
        breakdown: {
            caption_tokens: captionCost.tokens,
            image_calls: imageCost.calls
        }
    };
}

module.exports = {
    logCost,
    getTotalCost,
    getCostLogs,
    getCostSummary,
    estimateCampaignCost,
    calculateCaptionCost,
    calculateImageCost,
    PRICING
};
