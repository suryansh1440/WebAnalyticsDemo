/**
 * Performance and Efficiency Test Script
 * Tests high-volume ingestion, concurrent requests, and system throughput
 * Run: node test-performance.js
 */

const API_URL = process.env.API_URL || 'http://localhost:3000';

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Performance metrics
const metrics = {
  totalEvents: 0,
  successfulEvents: 0,
  failedEvents: 0,
  responseTimes: [],
  startTime: null,
  endTime: null,
  concurrentRequests: 0,
  eventsPerSecond: 0,
  averageResponseTime: 0,
  minResponseTime: Infinity,
  maxResponseTime: 0,
  p50: 0,
  p95: 0,
  p99: 0,
};

// Generate random event data
function generateEvent(siteId, index) {
  const paths = ['/pricing', '/blog/post-1', '/', '/about', '/contact', '/products', '/features'];
  const eventTypes = ['page_view', 'click', 'scroll'];
  
  return {
    site_id: siteId || `site-${Math.floor(Math.random() * 10)}`,
    event_type: eventTypes[Math.floor(Math.random() * eventTypes.length)],
    path: paths[Math.floor(Math.random() * paths.length)],
    user_id: `user-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
  };
}

// Single event ingestion with timing
async function ingestEvent(event, index) {
  const startTime = performance.now();
  try {
    const response = await fetch(`${API_URL}/event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(event),
    });
    const endTime = performance.now();
    const responseTime = endTime - startTime;
    
    metrics.responseTimes.push(responseTime);
    metrics.totalEvents++;
    
    if (response.ok) {
      metrics.successfulEvents++;
      return { success: true, responseTime, index };
    } else {
      metrics.failedEvents++;
      const data = await response.json();
      return { success: false, responseTime, error: data.message, index };
    }
  } catch (error) {
    const endTime = performance.now();
    const responseTime = endTime - startTime;
    metrics.responseTimes.push(responseTime);
    metrics.failedEvents++;
    metrics.totalEvents++;
    return { success: false, responseTime, error: error.message, index };
  }
}

// Calculate statistics
function calculateStats() {
  if (metrics.responseTimes.length === 0) return;
  
  const sorted = [...metrics.responseTimes].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  
  metrics.averageResponseTime = sum / sorted.length;
  metrics.minResponseTime = sorted[0];
  metrics.maxResponseTime = sorted[sorted.length - 1];
  metrics.p50 = sorted[Math.floor(sorted.length * 0.50)];
  metrics.p95 = sorted[Math.floor(sorted.length * 0.95)];
  metrics.p99 = sorted[Math.floor(sorted.length * 0.99)];
  
  if (metrics.endTime && metrics.startTime) {
    const duration = (metrics.endTime - metrics.startTime) / 1000; // seconds
    metrics.eventsPerSecond = metrics.totalEvents / duration;
  }
}

// Print statistics
function printStats() {
  log('\n' + '='.repeat(60), 'cyan');
  log('📊 PERFORMANCE TEST RESULTS', 'cyan');
  log('='.repeat(60), 'cyan');
  
  log('\n📈 Overall Metrics:', 'blue');
  log(`   Total Events Sent: ${metrics.totalEvents}`, 'green');
  log(`   Successful: ${metrics.successfulEvents} (${((metrics.successfulEvents / metrics.totalEvents) * 100).toFixed(2)}%)`, 'green');
  log(`   Failed: ${metrics.failedEvents} (${((metrics.failedEvents / metrics.totalEvents) * 100).toFixed(2)}%)`, metrics.failedEvents > 0 ? 'yellow' : 'green');
  
  if (metrics.endTime && metrics.startTime) {
    const duration = ((metrics.endTime - metrics.startTime) / 1000).toFixed(2);
    log(`   Total Duration: ${duration}s`, 'green');
    log(`   Throughput: ${metrics.eventsPerSecond.toFixed(2)} events/second`, 'green');
  }
  
  log('\n⏱️  Response Time Statistics (ms):', 'blue');
  log(`   Average: ${metrics.averageResponseTime.toFixed(2)}ms`, 'green');
  log(`   Minimum: ${metrics.minResponseTime.toFixed(2)}ms`, 'green');
  log(`   Maximum: ${metrics.maxResponseTime.toFixed(2)}ms`, 'green');
  log(`   P50 (Median): ${metrics.p50.toFixed(2)}ms`, 'green');
  log(`   P95: ${metrics.p95.toFixed(2)}ms`, 'green');
  log(`   P99: ${metrics.p99.toFixed(2)}ms`, 'green');
  
  // Performance rating
  log('\n🎯 Performance Rating:', 'blue');
  if (metrics.averageResponseTime < 10) {
    log('   ⭐⭐⭐⭐⭐ Excellent (< 10ms average)', 'green');
  } else if (metrics.averageResponseTime < 50) {
    log('   ⭐⭐⭐⭐ Very Good (< 50ms average)', 'green');
  } else if (metrics.averageResponseTime < 100) {
    log('   ⭐⭐⭐ Good (< 100ms average)', 'yellow');
  } else {
    log('   ⭐⭐ Needs Improvement (> 100ms average)', 'red');
  }
  
  if (metrics.eventsPerSecond > 1000) {
    log('   🚀 Throughput: Excellent (> 1000 req/s)', 'green');
  } else if (metrics.eventsPerSecond > 500) {
    log('   🚀 Throughput: Very Good (> 500 req/s)', 'green');
  } else if (metrics.eventsPerSecond > 100) {
    log('   🚀 Throughput: Good (> 100 req/s)', 'yellow');
  } else {
    log('   🚀 Throughput: Could be improved', 'yellow');
  }
  
  log('\n' + '='.repeat(60), 'cyan');
}

// Test 1: Sequential ingestion (baseline)
async function testSequential(count = 100) {
  log('\n📋 Test 1: Sequential Ingestion (Baseline)', 'blue');
  log(`   Sending ${count} events one by one...`, 'yellow');
  
  metrics.startTime = performance.now();
  
  for (let i = 0; i < count; i++) {
    const event = generateEvent('site-perf-test', i);
    await ingestEvent(event, i);
    
    // Progress indicator
    if ((i + 1) % 10 === 0) {
      process.stdout.write(`\r   Progress: ${i + 1}/${count} events sent...`);
    }
  }
  
  metrics.endTime = performance.now();
  process.stdout.write('\r' + ' '.repeat(50) + '\r');
  
  calculateStats();
  log(`   ✅ Completed ${count} sequential requests`, 'green');
}

// Test 2: Concurrent batch ingestion
async function testConcurrentBatch(batchSize = 50, batches = 10) {
  log('\n📋 Test 2: Concurrent Batch Ingestion', 'blue');
  log(`   Sending ${batches} batches of ${batchSize} concurrent events...`, 'yellow');
  
  metrics.startTime = performance.now();
  let totalSent = 0;
  
  for (let batch = 0; batch < batches; batch++) {
    const promises = [];
    for (let i = 0; i < batchSize; i++) {
      const event = generateEvent('site-perf-test', totalSent);
      promises.push(ingestEvent(event, totalSent));
      totalSent++;
    }
    
    await Promise.all(promises);
    log(`   ✅ Batch ${batch + 1}/${batches} completed (${totalSent} total events)`, 'green');
  }
  
  metrics.endTime = performance.now();
  calculateStats();
  log(`   ✅ Completed ${totalSent} concurrent requests`, 'green');
}

// Test 3: High-volume stress test
async function testHighVolume(totalEvents = 1000, concurrency = 100) {
  log('\n📋 Test 3: High-Volume Stress Test', 'blue');
  log(`   Sending ${totalEvents} events with ${concurrency} concurrent requests...`, 'yellow');
  
  metrics.startTime = performance.now();
  let sent = 0;
  const batches = Math.ceil(totalEvents / concurrency);
  
  for (let batch = 0; batch < batches; batch++) {
    const batchSize = Math.min(concurrency, totalEvents - sent);
    const promises = [];
    
    for (let i = 0; i < batchSize; i++) {
      const event = generateEvent('site-stress-test', sent);
      promises.push(ingestEvent(event, sent));
      sent++;
    }
    
    await Promise.all(promises);
    const progress = ((sent / totalEvents) * 100).toFixed(1);
    process.stdout.write(`\r   Progress: ${sent}/${totalEvents} (${progress}%) - ${metrics.successfulEvents} successful`);
  }
  
  metrics.endTime = performance.now();
  process.stdout.write('\r' + ' '.repeat(80) + '\r');
  calculateStats();
  log(`   ✅ Completed ${sent} high-volume requests`, 'green');
}

// Test 4: Burst test (rapid fire)
async function testBurst(burstSize = 200) {
  log('\n📋 Test 4: Burst Test (Rapid Fire)', 'blue');
  log(`   Sending ${burstSize} events as fast as possible...`, 'yellow');
  
  metrics.startTime = performance.now();
  
  const promises = [];
  for (let i = 0; i < burstSize; i++) {
    const event = generateEvent('site-burst-test', i);
    promises.push(ingestEvent(event, i));
  }
  
  await Promise.all(promises);
  metrics.endTime = performance.now();
  calculateStats();
  log(`   ✅ Completed ${burstSize} burst requests`, 'green');
}

// Test 5: Processing verification (check if events are being processed)
async function testProcessingVerification(siteId, waitTime = 5000) {
  log('\n📋 Test 5: Processing Verification', 'blue');
  log(`   Checking if events are being processed correctly...`, 'yellow');
  
  // Send a known set of events
  const testEvents = [
    { site_id: siteId, event_type: 'page_view', path: '/test-path-1', user_id: 'test-user-1', timestamp: new Date().toISOString() },
    { site_id: siteId, event_type: 'page_view', path: '/test-path-1', user_id: 'test-user-2', timestamp: new Date().toISOString() },
    { site_id: siteId, event_type: 'page_view', path: '/test-path-2', user_id: 'test-user-1', timestamp: new Date().toISOString() },
  ];
  
  for (const event of testEvents) {
    await ingestEvent(event, 0);
  }
  
  log(`   ⏳ Waiting ${waitTime / 1000}s for processing...`, 'yellow');
  await new Promise(resolve => setTimeout(resolve, waitTime));
  
  // Check stats
  try {
    const today = new Date().toISOString().split('T')[0];
    const response = await fetch(`${API_URL}/stats?site_id=${siteId}&date=${today}`);
    const stats = await response.json();
    
    if (response.ok) {
      log(`   ✅ Events processed successfully`, 'green');
      log(`      Total Views: ${stats.total_views}`, 'green');
      log(`      Unique Users: ${stats.unique_users}`, 'green');
      log(`      Top Paths: ${stats.top_paths.length}`, 'green');
    } else {
      log(`   ⚠️  Could not verify processing`, 'yellow');
    }
  } catch (error) {
    log(`   ⚠️  Error verifying: ${error.message}`, 'yellow');
  }
}

// Reset metrics
function resetMetrics() {
  metrics.totalEvents = 0;
  metrics.successfulEvents = 0;
  metrics.failedEvents = 0;
  metrics.responseTimes = [];
  metrics.startTime = null;
  metrics.endTime = null;
  metrics.averageResponseTime = 0;
  metrics.minResponseTime = Infinity;
  metrics.maxResponseTime = 0;
  metrics.p50 = 0;
  metrics.p95 = 0;
  metrics.p99 = 0;
  metrics.eventsPerSecond = 0;
}

// Main test runner
async function runPerformanceTests() {
  log('\n🚀 Starting Performance & Efficiency Tests', 'cyan');
  log(`   API URL: ${API_URL}`, 'cyan');
  log('   This will test system performance under various load conditions\n', 'yellow');
  
  // Check if API is running
  try {
    const healthCheck = await fetch(`${API_URL}/health`);
    if (!healthCheck.ok) {
      log('\n❌ API server is not running!', 'red');
      log('   Please start the server: npm start', 'yellow');
      return;
    }
  } catch (error) {
    log('\n❌ Cannot connect to API server!', 'red');
    log('   Please start the server: npm start', 'yellow');
    log(`   Error: ${error.message}`, 'red');
    return;
  }
  
  log('✅ API server is running\n', 'green');
  
  const allResults = [];
  
  // Test 1: Sequential
  resetMetrics();
  await testSequential(100);
  allResults.push({ test: 'Sequential (100)', ...metrics });
  printStats();
  
  // Wait between tests
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Test 2: Concurrent batches
  resetMetrics();
  await testConcurrentBatch(50, 10);
  allResults.push({ test: 'Concurrent Batches (50x10)', ...metrics });
  printStats();
  
  // Wait between tests
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Test 3: High volume
  resetMetrics();
  await testHighVolume(1000, 100);
  allResults.push({ test: 'High Volume (1000)', ...metrics });
  printStats();
  
  // Wait between tests
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Test 4: Burst
  resetMetrics();
  await testBurst(200);
  allResults.push({ test: 'Burst (200)', ...metrics });
  printStats();
  
  // Test 5: Processing verification
  await testProcessingVerification('site-perf-test', 5000);
  
  // Final summary
  log('\n' + '='.repeat(60), 'cyan');
  log('📊 FINAL SUMMARY', 'cyan');
  log('='.repeat(60), 'cyan');
  
  log('\nTest Results Comparison:', 'blue');
  allResults.forEach((result, index) => {
    log(`\n${index + 1}. ${result.test}:`, 'yellow');
    log(`   Events: ${result.totalEvents} | Success: ${result.successfulEvents} | Failed: ${result.failedEvents}`, 'green');
    log(`   Avg Response: ${result.averageResponseTime.toFixed(2)}ms | Throughput: ${result.eventsPerSecond.toFixed(2)} req/s`, 'green');
    log(`   P95: ${result.p95.toFixed(2)}ms | P99: ${result.p99.toFixed(2)}ms`, 'green');
  });
  
  // Best performance
  const bestThroughput = allResults.reduce((best, current) => 
    current.eventsPerSecond > best.eventsPerSecond ? current : best
  );
  
  const bestLatency = allResults.reduce((best, current) => 
    current.averageResponseTime < best.averageResponseTime ? current : best
  );
  
  log('\n🏆 Best Performance:', 'blue');
  log(`   Highest Throughput: ${bestThroughput.test} - ${bestThroughput.eventsPerSecond.toFixed(2)} req/s`, 'green');
  log(`   Lowest Latency: ${bestLatency.test} - ${bestLatency.averageResponseTime.toFixed(2)}ms avg`, 'green');
  
  log('\n✨ Performance tests completed!', 'cyan');
  log('='.repeat(60) + '\n', 'cyan');
}

// Run tests
runPerformanceTests().catch(error => {
  log(`\n💥 Test runner error: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});

