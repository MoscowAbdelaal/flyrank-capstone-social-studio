const { Queue, Worker } = require('bullmq');
const IORedis = require('ioredis');

const redisConnection = new IORedis({
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    maxRetriesPerRequest: null,
});

// Queue for publishing jobs
const publishQueue = new Queue('publish-queue', {
    connection: redisConnection,
});

/**
 * Schedule a post for publishing
 * @param {Object} params - Scheduling parameters
 * @param {string} params.postId - Post ID
 * @param {string} params.platform - Platform name
 * @param {string} params.content - Post content
 * @param {string} params.imageUrl - Image URL
 * @param {string} params.idempotencyKey - Idempotency key
 * @param {Object} params.tokenData - Encrypted token data
 * @param {Date} params.scheduledFor - When to publish
 * @returns {Promise<Object>} - Job result
 */
async function schedulePublish({ postId, platform, content, imageUrl, idempotencyKey, tokenData, scheduledFor }) {
    const delay = Math.max(0, scheduledFor.getTime() - Date.now());

    const job = await publishQueue.add(
        'publish-post',
        {
            postId,
            platform,
            content,
            imageUrl,
            idempotencyKey,
            tokenData,
        },
        {
            delay,
            jobId: `publish-${postId}`,
            attempts: 3,
            backoff: {
                type: 'exponential',
                delay: 1000,
            },
            removeOnComplete: true,
            removeOnFail: false,
        }
    );

    return {
        jobId: job.id,
        scheduledFor: scheduledFor.toISOString(),
        delay: delay,
    };
}

/**
 * Create a worker for processing publish jobs
 * @param {Function} publishFn - Function to publish a post
 * @returns {Worker} - BullMQ worker
 */
function createPublishWorker(publishFn) {
    const worker = new Worker(
        'publish-queue',
        async (job) => {
            const { postId, platform, content, imageUrl, idempotencyKey, tokenData } = job.data;
            console.log(`📤 Processing publish job for ${platform}: ${postId}`);

            try {
                const result = await publishFn({
                    platform,
                    content,
                    imageUrl,
                    idempotencyKey,
                    tokenData,
                });

                return result;
            } catch (error) {
                console.error(`❌ Publish job failed for ${platform}:`, error.message);
                throw error;
            }
        },
        {
            connection: redisConnection,
            concurrency: 3,
            removeOnComplete: true,
            removeOnFail: false,
        }
    );

    worker.on('completed', (job, result) => {
        console.log(`✅ Publish job completed: ${job.id}`);
    });

    worker.on('failed', (job, error) => {
        console.error(`❌ Publish job failed: ${job?.id}`, error.message);
    });

    return worker;
}

/**
 * Get job status
 * @param {string} jobId - Job ID
 * @returns {Promise<Object>} - Job status
 */
async function getJobStatus(jobId) {
    const job = await publishQueue.getJob(jobId);
    if (!job) {
        return { status: 'not_found' };
    }

    const state = await job.getState();
    return {
        jobId: job.id,
        status: state,
        data: job.data,
        attempts: job.attemptsMade,
        scheduledFor: job.delay ? new Date(Date.now() + job.delay).toISOString() : null,
    };
}

/**
 * Cancel a scheduled job
 * @param {string} jobId - Job ID
 * @returns {Promise<boolean>} - True if cancelled
 */
async function cancelJob(jobId) {
    const job = await publishQueue.getJob(jobId);
    if (job) {
        await job.remove();
        return true;
    }
    return false;
}

/**
 * Get queue metrics
 * @returns {Promise<Object>} - Queue metrics
 */
async function getQueueMetrics() {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
        publishQueue.getWaitingCount(),
        publishQueue.getActiveCount(),
        publishQueue.getCompletedCount(),
        publishQueue.getFailedCount(),
        publishQueue.getDelayedCount(),
    ]);

    return {
        waiting,
        active,
        completed,
        failed,
        delayed,
        total: waiting + active + completed + failed + delayed,
    };
}

module.exports = {
    schedulePublish,
    createPublishWorker,
    getJobStatus,
    cancelJob,
    getQueueMetrics,
    publishQueue,
};
