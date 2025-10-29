import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import { applyWSSHandler } from '@trpc/server/adapters/ws';
import Redis from 'ioredis';
import { WebSocketServer } from 'ws';
import { z } from 'zod';
import { observable } from '@trpc/server/observable';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

// Types
interface AnomalyAlert {
  id: string;
  timestamp: string;
  source: string;
  log: string;
  classification: string;
  confidence: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

interface LogStatistics {
  totalLogs: number;
  totalAnomalies: number;
  anomalyPercentage: number;
  classificationBreakdown: {
    [key: string]: number;
  };
  severityBreakdown: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  lastUpdated: string;
}

// Redis clients
const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
});

const pubSubRedis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
});

const ALERT_CHANNEL = process.env.ALERT_CHANNEL || 'alerts';
const LOG_STREAM_NAME = process.env.LOG_STREAM_NAME || 'app-logs';

// Initialize tRPC
const t = initTRPC.create();

const router = t.router;
const publicProcedure = t.procedure;

// Statistics tracking
let statistics: LogStatistics = {
  totalLogs: 0,
  totalAnomalies: 0,
  anomalyPercentage: 0,
  classificationBreakdown: {},
  severityBreakdown: { low: 0, medium: 0, high: 0, critical: 0 },
  lastUpdated: new Date().toISOString(),
};

// Update statistics periodically
async function updateStatistics() {
  try {
    // Get stream info
    const streamInfo = await redis.xinfo('STREAM', LOG_STREAM_NAME);
    const totalLogs = parseInt(streamInfo[1] as string) || 0;

    statistics.totalLogs = totalLogs;
    statistics.anomalyPercentage =
      totalLogs > 0 ? (statistics.totalAnomalies / totalLogs) * 100 : 0;
    statistics.lastUpdated = new Date().toISOString();
  } catch (err) {
    console.error('[tRPC API] Error updating statistics:', err);
  }
}

// Update statistics every 10 seconds
setInterval(updateStatistics, 10000);

// App router
const appRouter = router({
  // Health check
  health: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Get statistics
  getStatistics: publicProcedure.query(async () => {
    await updateStatistics();
    return statistics;
  }),

  // Get recent anomalies
  getRecentAnomalies: publicProcedure
    .input(
      z.object({
        count: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      // In a real system, you'd store anomalies in a separate Redis list or database
      // For now, we'll return an empty array
      return [];
    }),

  // Subscribe to anomalies
  onAnomaly: publicProcedure.subscription(() => {
    return observable<AnomalyAlert>((emit) => {
      console.log('[tRPC API] New subscription to anomaly alerts');

      // Subscribe to Redis Pub/Sub channel
      pubSubRedis.subscribe(ALERT_CHANNEL, (err) => {
        if (err) {
          console.error('[tRPC API] Subscribe error:', err);
          emit.error(err);
        } else {
          console.log(`[tRPC API] Subscribed to channel: ${ALERT_CHANNEL}`);
        }
      });

      // Handle incoming messages
      const messageHandler = (channel: string, message: string) => {
        if (channel === ALERT_CHANNEL) {
          try {
            const alert: AnomalyAlert = JSON.parse(message);
            console.log(
              `[tRPC API] Received anomaly: ${alert.classification} - Severity: ${alert.severity}`
            );

            // Update statistics
            statistics.totalAnomalies++;
            statistics.classificationBreakdown[alert.classification] =
              (statistics.classificationBreakdown[alert.classification] || 0) + 1;
            statistics.severityBreakdown[alert.severity]++;

            // Emit to subscribers
            emit.next(alert);
          } catch (err) {
            console.error('[tRPC API] Error parsing alert:', err);
          }
        }
      };

      pubSubRedis.on('message', messageHandler);

      // Cleanup on unsubscribe
      return () => {
        console.log('[tRPC API] Unsubscribing from anomaly alerts');
        pubSubRedis.off('message', messageHandler);
        pubSubRedis.unsubscribe(ALERT_CHANNEL);
      };
    });
  }),

  // Subscribe to all logs (for monitoring)
  onLog: publicProcedure.subscription(() => {
    return observable<any>((emit) => {
      console.log('[tRPC API] New subscription to all logs');
      
      let isActive = true;
      let lastId = '$'; // Start from latest

      const pollLogs = async () => {
        while (isActive) {
          try {
            const results = await redis.xread(
              'BLOCK',
              1000,
              'STREAMS',
              LOG_STREAM_NAME,
              lastId
            );

            if (results) {
              for (const [stream, messages] of results) {
                for (const [id, fields] of messages) {
                  lastId = id;
                  
                  const logEntry: any = {};
                  for (let i = 0; i < fields.length; i += 2) {
                    const key = fields[i];
                    const value = fields[i + 1];
                    try {
                      logEntry[key] = JSON.parse(value);
                    } catch {
                      logEntry[key] = value;
                    }
                  }

                  emit.next({ id, ...logEntry });
                }
              }
            }
          } catch (err) {
            console.error('[tRPC API] Error polling logs:', err);
            await new Promise(resolve => setTimeout(resolve, 5000));
          }
        }
      };

      pollLogs();

      return () => {
        console.log('[tRPC API] Unsubscribing from all logs');
        isActive = false;
      };
    });
  }),
});

export type AppRouter = typeof appRouter;

// Create HTTP server for queries/mutations
const server = createHTTPServer({
  middleware: cors(),
  router: appRouter,
  createContext() {
    return {};
  },
});

// Create WebSocket server for subscriptions
const wss = new WebSocketServer({
  port: 3002,
});

const handler = applyWSSHandler({
  wss,
  router: appRouter,
  createContext() {
    return {};
  },
});

// Start servers
const PORT = parseInt(process.env.TRPC_API_PORT || '3001');

server.listen(PORT);

console.log('='.repeat(50));
console.log('tRPC API Server');
console.log('='.repeat(50));
console.log(`HTTP Server listening on port ${PORT}`);
console.log(`WebSocket Server listening on port 3002`);
console.log(`Redis host: ${process.env.REDIS_HOST}`);
console.log(`Alert channel: ${ALERT_CHANNEL}`);
console.log('='.repeat(50));

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n[tRPC API] SIGTERM received, shutting down gracefully...');
  handler.broadcastReconnectNotification();
  wss.close();
  redis.quit();
  pubSubRedis.quit();
  process.exit(0);
});

wss.on('connection', (ws) => {
  console.log('[tRPC API] WebSocket client connected');
  ws.once('close', () => {
    console.log('[tRPC API] WebSocket client disconnected');
  });
});
