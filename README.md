# Website Analytics Events Backend Service

High-performance backend service for capturing and analyzing website analytics events with minimal latency using asynchronous processing.

## Architecture

Three services working together:

```
Client → Ingestion API → Redis Queue → Immediate Response
                           ↓
                    Background Processor
                           ↓
                      MongoDB Database
```

1. **Ingestion API** - Fast endpoint that queues events (returns immediately)
2. **Background Processor** - Worker that processes queued events and saves to database
3. **Reporting API** - Endpoint that provides aggregated statistics

### Why Queue-Based?

The ingestion endpoint must be extremely fast. Instead of waiting for database writes, events are queued in Redis (microseconds) and processed asynchronously. This allows:
- **Fast responses** (< 10ms typical)
- **High throughput** (1000+ events/second)
- **Reliability** (automatic retries on failure)

## Quick Start

### Prerequisites
- Node.js (v14+)
- MongoDB (v4.4+)
- Redis (v6+)

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment:**
```bash
# Create .env file
MONGODB_URI=mongodb://localhost:27017/analytics
REDIS_HOST=localhost
REDIS_PORT=6379
PORT=3000
```

3. **Start MongoDB and Redis:**
```bash
# MongoDB
mongod
# or: brew services start mongodb-community (macOS)

# Redis
redis-server
# or: brew services start redis (macOS)
```

4. **Start services (2 terminals):**
```bash
# Terminal 1: API Server
npm start

# Terminal 2: Background Processor
npm run processor
```

5. **Test:**
```bash
npm run test:performance
```

## API Endpoints

### POST /event
Ingest an analytics event (fast, queues immediately)

**Request:**
```json
{
  "site_id": "site-abc-123",
  "event_type": "page_view",
  "path": "/pricing",
  "user_id": "user-xyz-789",
  "timestamp": "2025-11-12T19:30:01Z"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Event queued successfully"
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-abc-123",
    "event_type": "page_view",
    "path": "/pricing",
    "user_id": "user-xyz-789",
    "timestamp": "2025-11-12T19:30:01Z"
  }'
```

### GET /stats
Get aggregated statistics

**Query Parameters:**
- `site_id` (required)
- `date` (optional, YYYY-MM-DD format)

**Response:**
```json
{
  "site_id": "site-abc-123",
  "date": "2025-11-12",
  "total_views": 1450,
  "unique_users": 212,
  "top_paths": [
    { "path": "/pricing", "views": 700 },
    { "path": "/blog/post-1", "views": 500 }
  ]
}
```

**Example:**
```bash
curl "http://localhost:3000/stats?site_id=site-abc-123&date=2025-11-12"
```

### GET /health
Health check endpoint

## Database Schema

MongoDB collection with the following structure:

```javascript
{
  site_id: String (indexed),
  event_type: String,
  path: String (indexed),
  user_id: String,
  timestamp: Date (indexed),
  created_at: Date
}
```

**Indexes:** `site_id`, `timestamp`, `path`, `(site_id, timestamp)`, `(site_id, event_type)`

## Project Structure

```
tjra/
├── config/
│   ├── database.js      # MongoDB connection
│   └── queue.js         # Redis queue setup
├── controllers/
│   ├── event.controller.js
│   └── stats.controller.js
├── models/
│   └── Event.js         # Mongoose schema
├── routes/
│   ├── event.routes.js
│   └── stats.routes.js
├── index.js             # API server
├── processor.js         # Background worker
└── package.json
```

## Technology Stack

- **Node.js** with ES Modules
- **Express.js** - Web framework
- **MongoDB** with Mongoose - Database
- **Bull** (Redis) - Job queue
- **Redis** - Queue backend

## Performance

- **Ingestion latency:** < 10ms (typical)
- **Throughput:** 1000+ events/second
- **Processing:** Automatic retries with exponential backoff
- **Scalability:** Horizontal scaling supported

## Development

```bash
# Development mode with auto-reload
npm run dev              # API server
npm run dev:processor    # Background processor

# Performance testing
npm run test:performance
```

## License

ISC
