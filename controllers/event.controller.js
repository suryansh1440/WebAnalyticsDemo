import eventQueue from '../config/queue.js';

/**
 * Service 1: Ingestion API Controller
 * This endpoint must be extremely fast - it just validates and queues the event
 */
export const ingestEvent = async (req, res) => {
  try {
    const { site_id, event_type, path, user_id, timestamp } = req.body;

    // Validate required fields
    if (!site_id || typeof site_id !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'site_id is required and must be a string',
      });
    }

    if (!event_type || typeof event_type !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'event_type is required and must be a string',
      });
    }

    if (!path || typeof path !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'path is required and must be a string',
      });
    }

    if (!timestamp) {
      return res.status(400).json({
        success: false,
        message: 'timestamp is required',
      });
    }

    // Validate timestamp format (ISO 8601)
    const timestampDate = new Date(timestamp);
    if (isNaN(timestampDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'timestamp must be a valid ISO 8601 date string',
      });
    }

    // Validate user_id if provided
    if (user_id !== undefined && typeof user_id !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'user_id must be a string',
      });
    }

    // Add event to queue for asynchronous processing
    // This is non-blocking and returns immediately
    await eventQueue.add({
      site_id,
      event_type,
      path,
      user_id,
      timestamp,
    }, {
      priority: 1,
    });

    // Return success immediately without waiting for database write
    return res.status(200).json({
      success: true,
      message: 'Event queued successfully',
    });
  } catch (error) {
    console.error('Error ingesting event:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};
