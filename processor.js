/**
 * Service 2: Background Processor
 * This worker consumes events from the queue and writes them to the database
 * Run this as a separate process: node processor.js
 */

import dotenv from 'dotenv';
import eventQueue from './config/queue.js';
import Event from './models/Event.js';
import { initializeDatabase } from './config/database.js';

dotenv.config();

// Initialize database on startup
initializeDatabase()
  .then(() => {
    console.log('Processor started. Waiting for events...');

    // Process events from the queue
    eventQueue.process(async (job) => {
      const { site_id, event_type, path, user_id, timestamp } = job.data;

      try {
        // Validate required fields
        if (!site_id || !event_type || !path || !timestamp) {
          throw new Error('Missing required fields');
        }

        // Write event to database
        const event = new Event({
          site_id,
          event_type,
          path,
          user_id: user_id || null,
          timestamp: new Date(timestamp),
        });
        await event.save();

        console.log(`Processed event: ${event_type} for site ${site_id}`);
        return { success: true };
      } catch (error) {
        console.error('Error processing event:', error);
        throw error; // This will trigger retry logic
      }
    });

    // Handle processor errors
    eventQueue.on('failed', (job, err) => {
      console.error(`Job ${job.id} failed after retries:`, err);
    });

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      console.log('SIGTERM received, closing processor...');
      await eventQueue.close();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      console.log('SIGINT received, closing processor...');
      await eventQueue.close();
      process.exit(0);
    });
  })
  .catch((error) => {
    console.error('Failed to initialize processor:', error);
    process.exit(1);
  });
