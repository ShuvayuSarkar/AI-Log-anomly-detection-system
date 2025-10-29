#!/usr/bin/env node

/**
 * Log Generator Script
 * Generates various types of logs to demonstrate the anomaly detection system
 */

const LOG_TYPES = {
  INFO: [
    'User logged in successfully',
    'Database connection established',
    'API request completed in 45ms',
    'Cache hit for user profile',
    'Session created for user',
    'File uploaded successfully',
    'Email notification sent',
    'Background job completed',
  ],
  WARNING: [
    'High memory usage detected: 85%',
    'Slow database query: 2.5s',
    'API rate limit approaching',
    'Disk space running low: 15% remaining',
    'Connection pool near capacity',
    'Retry attempt 3 for external service',
    'Cache miss - falling back to database',
  ],
  ERROR: [
    'Failed to connect to database: connection timeout',
    'Uncaught exception in request handler',
    'Failed to send email notification',
    'File not found: /data/config.json',
    'Permission denied: unable to write to log file',
    'External API returned 500 error',
    'Invalid JSON in request body',
    'Authentication token expired',
  ],
  SQLI: [
    "Query: SELECT * FROM users WHERE id = '1' OR '1'='1'",
    "Suspicious input detected: admin'--",
    "Query contains: UNION SELECT password FROM users",
    "Potential SQL injection: ' DROP TABLE users--",
    "Query: SELECT * FROM admin WHERE username = 'admin' AND '1'='1",
  ],
  ANOMALY: [
    'Unusual traffic spike: 10000 requests in 1 minute',
    'Unexpected binary data in text field',
    'Access attempt from blacklisted IP: 192.168.1.100',
    'Multiple failed login attempts: 50 in 2 minutes',
    'Privilege escalation attempt detected',
    'Unusual database query pattern detected',
    'Unauthorized access to admin endpoint',
    'Data exfiltration pattern detected',
  ],
};

function getRandomElement(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function getRandomLogType() {
  const types = ['INFO', 'INFO', 'INFO', 'INFO', 'WARNING', 'ERROR', 'SQLI', 'ANOMALY'];
  return getRandomElement(types);
}

function generateLog() {
  const type = getRandomLogType();
  const message = getRandomElement(LOG_TYPES[type]);
  const timestamp = new Date().toISOString();
  
  const logLevel = type === 'INFO' ? 'INFO' : 
                   type === 'WARNING' ? 'WARN' : 
                   'ERROR';
  
  console.log(`[${timestamp}] [${logLevel}] ${message}`);
}

function startGenerating(interval = 2000) {
  console.log('🚀 Starting log generator...');
  console.log(`📊 Generating logs every ${interval}ms`);
  console.log('');
  
  // Generate initial log
  generateLog();
  
  // Generate logs at interval
  setInterval(() => {
    generateLog();
  }, interval);
}

// Parse command line arguments
const args = process.argv.slice(2);
const intervalArg = args.find(arg => arg.startsWith('--interval='));
const interval = intervalArg 
  ? parseInt(intervalArg.split('=')[1]) 
  : 2000;

startGenerating(interval);
