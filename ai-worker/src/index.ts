import Redis from 'ioredis';
import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config();

interface LogEntry {
  timestamp: string;
  source: string;
  container_name?: string;
  log: string;
  [key: string]: any;
}

interface HuggingFaceResponse {
  sequence: string;
  labels: string[];
  scores: number[];
}

interface AnomalyAlert {
  id: string;
  timestamp: string;
  source: string;
  log: string;
  classification: string;
  confidence: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

class AIWorker {
  private redis: Redis;
  private pubSubRedis: Redis;
  private consumerGroup: string;
  private consumerName: string;
  private streamName: string;
  private alertChannel: string;
  private apiKey: string;
  private isRunning: boolean = true;
  private processingCount: number = 0;

  constructor() {
    this.redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      maxRetriesPerRequest: null,
    });

    this.pubSubRedis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
    });

    this.consumerGroup = process.env.AI_WORKER_CONSUMER_GROUP || 'ai-workers';
    this.consumerName = process.env.AI_WORKER_CONSUMER_NAME || 'worker-1';
    this.streamName = process.env.LOG_STREAM_NAME || 'app-logs';
    this.alertChannel = process.env.ALERT_CHANNEL || 'alerts';
    this.apiKey = process.env.HUGGING_FACE_API_KEY || '';

    this.setupErrorHandlers();
    this.setupGracefulShutdown();
  }

  private setupErrorHandlers(): void {
    this.redis.on('error', (err) => {
      console.error('[AI Worker] Redis connection error:', err);
    });

    this.redis.on('connect', () => {
      console.log('[AI Worker] Connected to Redis');
    });

    this.pubSubRedis.on('error', (err) => {
      console.error('[AI Worker] PubSub Redis connection error:', err);
    });
  }

  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string) => {
      console.log(`\n[AI Worker] Received ${signal}, shutting down gracefully...`);
      this.isRunning = false;

      // Wait for ongoing processing
      while (this.processingCount > 0) {
        console.log(`[AI Worker] Waiting for ${this.processingCount} messages to complete...`);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      await this.redis.quit();
      await this.pubSubRedis.quit();
      console.log('[AI Worker] Shutdown complete');
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }

  async initialize(): Promise<void> {
    try {
      // Create consumer group if it doesn't exist
      try {
        await this.redis.xgroup(
          'CREATE',
          this.streamName,
          this.consumerGroup,
          '0',
          'MKSTREAM'
        );
        console.log(`[AI Worker] Created consumer group: ${this.consumerGroup}`);
      } catch (err: any) {
        if (err.message.includes('BUSYGROUP')) {
          console.log(`[AI Worker] Consumer group already exists: ${this.consumerGroup}`);
        } else {
          throw err;
        }
      }

      console.log('[AI Worker] Initialized successfully');
      console.log(`[AI Worker] Stream: ${this.streamName}`);
      console.log(`[AI Worker] Consumer Group: ${this.consumerGroup}`);
      console.log(`[AI Worker] Consumer Name: ${this.consumerName}`);
    } catch (err) {
      console.error('[AI Worker] Initialization error:', err);
      throw err;
    }
  }

  private async classifyLog(logText: string): Promise<{ label: string; score: number }> {
    const labels = [
      'Normal Information',
      'Error or Exception',
      'Warning or Alert',
      'SQL Injection Attack',
      'Security Anomaly',
      'Performance Issue'
    ];

    try {
      const response = await fetch(
        'https://api-inference.huggingface.co/models/facebook/bart-large-mnli',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            inputs: logText,
            parameters: { candidate_labels: labels },
          }),
        }
      );

      if (!response.ok) {
        if (response.status === 503) {
          console.warn('[AI Worker] Model is loading, retrying...');
          await new Promise(resolve => setTimeout(resolve, 2000));
          return this.classifyLog(logText);
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json() as HuggingFaceResponse;
      
      return {
        label: data.labels[0],
        score: data.scores[0],
      };
    } catch (err) {
      console.error('[AI Worker] Classification error:', err);
      // Fallback classification
      return { label: 'Unknown', score: 0 };
    }
  }

  private determineClassification(label: string): string {
    if (label.includes('Normal')) return 'Info';
    if (label.includes('Error')) return 'Error';
    if (label.includes('Warning')) return 'Warning';
    if (label.includes('SQL Injection')) return 'Potential SQLi Attack';
    if (label.includes('Security')) return 'Anomaly';
    if (label.includes('Performance')) return 'Warning';
    return 'Info';
  }

  private determineSeverity(classification: string, confidence: number): 'low' | 'medium' | 'high' | 'critical' {
    if (classification === 'Potential SQLi Attack') return 'critical';
    if (classification === 'Anomaly' && confidence > 0.8) return 'high';
    if (classification === 'Error' && confidence > 0.7) return 'high';
    if (classification === 'Warning') return 'medium';
    return 'low';
  }

  private isAnomaly(classification: string, confidence: number): boolean {
    // Define what constitutes an anomaly
    if (classification === 'Potential SQLi Attack') return true;
    if (classification === 'Anomaly') return true;
    if (classification === 'Error' && confidence > 0.7) return true;
    if (classification === 'Warning' && confidence > 0.8) return true;
    return false;
  }

  private async processLog(id: string, logEntry: LogEntry): Promise<void> {
    this.processingCount++;
    
    try {
      const logText = logEntry.log || JSON.stringify(logEntry);
      console.log(`[AI Worker] Processing log: ${id.substring(0, 20)}... - ${logText.substring(0, 100)}...`);

      // Classify the log using Hugging Face
      const { label, score } = await this.classifyLog(logText);
      const classification = this.determineClassification(label);
      
      console.log(`[AI Worker] Classification: ${classification} (${label}) - Confidence: ${(score * 100).toFixed(2)}%`);

      // Check if this is an anomaly
      if (this.isAnomaly(classification, score)) {
        const severity = this.determineSeverity(classification, score);
        
        const alert: AnomalyAlert = {
          id,
          timestamp: logEntry.timestamp || new Date().toISOString(),
          source: logEntry.source || 'unknown',
          log: logText,
          classification,
          confidence: score,
          severity,
        };

        // Publish to alerts channel
        await this.pubSubRedis.publish(
          this.alertChannel,
          JSON.stringify(alert)
        );

        console.log(`[AI Worker] 🚨 ANOMALY DETECTED! Severity: ${severity.toUpperCase()}`);
      }

      // Acknowledge the message
      await this.redis.xack(this.streamName, this.consumerGroup, id);
    } catch (err) {
      console.error(`[AI Worker] Error processing log ${id}:`, err);
      // Don't acknowledge on error - message will be redelivered
    } finally {
      this.processingCount--;
    }
  }

  async start(): Promise<void> {
    console.log('[AI Worker] Starting to consume logs...');

    while (this.isRunning) {
      try {
        // Read from the stream using consumer group
        // XREADGROUP GROUP <group> <consumer> BLOCK <ms> STREAMS <stream> >
        const results = await this.redis.xreadgroup(
          'GROUP',
          this.consumerGroup,
          this.consumerName,
          'BLOCK',
          5000, // Block for 5 seconds
          'COUNT',
          10, // Process up to 10 messages at once
          'STREAMS',
          this.streamName,
          '>' // Read only new messages
        );

        if (results) {
          for (const [stream, messages] of results) {
            for (const [id, fields] of messages) {
              // Parse the log entry
              const logEntry: LogEntry = {};
              for (let i = 0; i < fields.length; i += 2) {
                const key = fields[i];
                const value = fields[i + 1];
                try {
                  logEntry[key] = JSON.parse(value);
                } catch {
                  logEntry[key] = value;
                }
              }

              // Process the log
              await this.processLog(id, logEntry);
            }
          }
        }

        // Also check for pending messages that weren't acknowledged
        const pendingResults = await this.redis.xreadgroup(
          'GROUP',
          this.consumerGroup,
          this.consumerName,
          'COUNT',
          5,
          'STREAMS',
          this.streamName,
          '0' // Read pending messages
        );

        if (pendingResults && pendingResults.length > 0) {
          console.log('[AI Worker] Processing pending messages...');
          for (const [stream, messages] of pendingResults) {
            for (const [id, fields] of messages) {
              const logEntry: LogEntry = {};
              for (let i = 0; i < fields.length; i += 2) {
                const key = fields[i];
                const value = fields[i + 1];
                try {
                  logEntry[key] = JSON.parse(value);
                } catch {
                  logEntry[key] = value;
                }
              }
              await this.processLog(id, logEntry);
            }
          }
        }
      } catch (err) {
        console.error('[AI Worker] Error in main loop:', err);
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
  }
}

// Main entry point
async function main() {
  console.log('='.repeat(50));
  console.log('AI Log Anomaly Detection Worker');
  console.log('='.repeat(50));

  const worker = new AIWorker();
  
  try {
    await worker.initialize();
    await worker.start();
  } catch (err) {
    console.error('[AI Worker] Fatal error:', err);
    process.exit(1);
  }
}

main();
