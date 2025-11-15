import Queue from 'bull';
import dotenv from 'dotenv';

dotenv.config();

// Redis configuration
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
};

// Create event queue
const eventQueue = new Queue('analytics-events', {
  redis: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      age: 3600, // Keep completed jobs for 1 hour
      count: 1000, // Keep max 1000 completed jobs
    },
    removeOnFail: {
      age: 24 * 3600, // Keep failed jobs for 24 hours
    },
  },
});

// Handle queue errors
eventQueue.on('error', (error) => {
  console.error('Queue error:', error);
});

eventQueue.on('waiting', (jobId) => {
  console.log(`Job ${jobId} is waiting`);
});

eventQueue.on('active', (job) => {
  console.log(`Processing job ${job.id}`);
});

eventQueue.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

eventQueue.on('failed', (job, err) => {
  console.error(`Job ${job.id} failed:`, err);
});

export default eventQueue;
