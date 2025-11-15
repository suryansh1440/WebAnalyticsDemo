import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  site_id: {
    type: String,
    required: true,
    index: true,
  },
  event_type: {
    type: String,
    required: true,
  },
  path: {
    type: String,
    required: true,
    index: true,
  },
  user_id: {
    type: String,
    default: null,
  },
  timestamp: {
    type: Date,
    required: true,
    index: true,
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: false,
});

// Compound index for common query patterns
eventSchema.index({ site_id: 1, timestamp: 1 });
eventSchema.index({ site_id: 1, event_type: 1 });

const Event = mongoose.model('Event', eventSchema);

export default Event;
