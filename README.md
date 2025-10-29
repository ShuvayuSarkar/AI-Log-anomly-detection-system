# 🔍 Real-Time AI Log Anomaly Detection System

An enterprise-grade, real-time log anomaly detection system powered by AI, featuring containerized microservices, streaming data processing, and a beautiful live dashboard.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         NGINX Reverse Proxy                      │
│                    (Port 80, WebSocket Support)                  │
└────────────┬────────────────────────────────┬───────────────────┘
             │                                │
             ▼                                ▼
    ┌────────────────┐              ┌─────────────────┐
    │  Next.js       │              │  tRPC API       │
    │  Frontend      │◄─WebSocket──►│  Server         │
    │  Dashboard     │              │  (WS: 3002)     │
    └────────────────┘              └────────┬────────┘
                                             │
                                             ▼
                                    ┌─────────────────┐
                                    │     Redis       │
                                    │  Pub/Sub +      │
                                    │  Streams        │
                                    └────────┬────────┘
                                             │
                        ┌────────────────────┼────────────────────┐
                        │                    │                    │
                        ▼                    ▼                    ▼
              ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐
              │    Fluentd       │  │   AI Worker      │  │     All      │
              │  Log Collector   │  │   (HuggingFace)  │  │  Containers  │
              │  (Streams)       │  │  Classification  │  │   (logs)     │
              └──────────────────┘  └──────────────────┘  └──────────────┘
```

## 🎯 Key Features

### 1. **Real-Time Log Collection**
- Fluentd collects stdout logs from all Docker containers
- Logs are forwarded to Redis Streams for persistent queuing
- Non-blocking, high-throughput log ingestion

### 2. **AI-Powered Classification**
- Uses Hugging Face Zero-Shot Classification API
- Classifies logs into categories:
  - ✅ **Info**: Normal operations
  - ⚡ **Warning**: Potential issues
  - ❌ **Error**: Application errors
  - ⚠️ **Potential SQLi Attack**: SQL injection attempts
  - 🔴 **Anomaly**: Security threats and unusual patterns
  - 📊 **Performance Issue**: Slow queries and high resource usage

### 3. **Redis Streams & Consumer Groups**
- At-least-once delivery guarantee
- Horizontal scalability with consumer groups
- Persistent log queue with backpressure handling

### 4. **Real-Time Alerting**
- Redis Pub/Sub for instant anomaly notifications
- WebSocket streaming to frontend
- Live dashboard updates with zero polling

### 5. **Type-Safe tRPC API**
- End-to-end type safety from backend to frontend
- WebSocket subscriptions for real-time data
- HTTP endpoints for queries and mutations

### 6. **Beautiful Dashboard**
- Live anomaly feed with color-coded severity
- Real-time statistics and charts
- Classification and severity breakdowns
- Responsive design for all devices

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Hugging Face API Key ([Get one here](https://huggingface.co/settings/tokens))

### Installation

1. **Clone the repository**
   ```bash
   cd /home/delicatemedic/Documents/Web/ngnix-app
   ```

2. **Create environment file**
   ```bash
   cp .env.example .env
   ```

3. **Add your Hugging Face API key**
   ```bash
   nano .env
   # Update HUGGING_FACE_API_KEY with your actual key
   ```

4. **Start the system**
   ```bash
   docker-compose up --build
   ```

5. **Access the dashboard**
   Open your browser to: http://localhost

## 📊 System Components

### 1. Fluentd Container
- **Purpose**: Collects logs from all Docker containers
- **Output**: Redis Stream (`app-logs`)
- **Config**: `fluentd/conf/fluent.conf`

### 2. Redis Container
- **Purpose**: 
  - Stream: Persistent log queue
  - Pub/Sub: Real-time anomaly alerts
- **Ports**: 6379 (internal)

### 3. AI Worker Container
- **Purpose**: Process logs with Hugging Face API
- **Features**:
  - Consumer group for at-least-once delivery
  - Graceful shutdown handling
  - Automatic retry on API rate limits
  - Publishes anomalies to Pub/Sub
- **Code**: `ai-worker/src/index.ts`

### 4. tRPC API Server
- **Purpose**: Type-safe API with WebSocket subscriptions
- **Endpoints**:
  - `health`: Health check
  - `getStatistics`: Fetch log statistics
  - `onAnomaly`: WebSocket subscription for anomalies
  - `onLog`: WebSocket subscription for all logs
- **Ports**: 
  - HTTP: 3001
  - WebSocket: 3002
- **Code**: `trpc-api/src/index.ts`

### 5. Frontend (Next.js)
- **Purpose**: Real-time dashboard
- **Features**:
  - Live anomaly feed
  - Statistics panel with charts
  - Color-coded severity indicators
  - Automatic reconnection
- **Port**: 3000 (internal)
- **Code**: `frontend/src/`

### 6. Nginx
- **Purpose**: Reverse proxy with WebSocket support
- **Routes**:
  - `/` → Frontend
  - `/api/trpc` → tRPC HTTP API
  - `/ws` → tRPC WebSocket
- **Port**: 80 (exposed)

### 7. Log Generator
- **Purpose**: Generate test logs for demonstration
- **Features**:
  - Simulates various log types
  - Configurable interval
  - Includes SQL injection patterns
- **Code**: `log-generator/generate-logs.js`

## 🔧 Configuration

### Environment Variables

```bash
# Hugging Face API Configuration
HUGGING_FACE_API_KEY=your_api_key_here

# Redis Configuration
REDIS_HOST=redis
REDIS_PORT=6379

# tRPC API Configuration
TRPC_API_PORT=3001
NODE_ENV=development

# Frontend Configuration
NEXT_PUBLIC_API_URL=http://localhost:80

# AI Worker Configuration
AI_WORKER_CONSUMER_GROUP=ai-workers
AI_WORKER_CONSUMER_NAME=worker-1
LOG_STREAM_NAME=app-logs
ALERT_CHANNEL=alerts
```

## 📈 Scaling

### Horizontal Scaling of AI Workers

Add more AI workers to process logs faster:

```bash
docker-compose up --scale ai-worker=3
```

Each worker will join the same consumer group and process different messages.

### Adjusting Log Generation Rate

Modify the log generator interval in `docker-compose.yml`:

```yaml
log-generator:
  command: ["node", "generate-logs.js", "--interval=1000"]  # 1 second
```

## 🛠️ Development

### Local Development (without Docker)

1. **Start Redis**
   ```bash
   docker run -p 6379:6379 redis:7-alpine
   ```

2. **AI Worker**
   ```bash
   cd ai-worker
   npm install
   npm run dev
   ```

3. **tRPC API**
   ```bash
   cd trpc-api
   npm install
   npm run dev
   ```

4. **Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### Testing the System

1. **Check Redis Streams**
   ```bash
   docker exec -it log-anomaly-redis redis-cli
   XLEN app-logs
   XREAD COUNT 2 STREAMS app-logs 0
   ```

2. **Monitor AI Worker**
   ```bash
   docker logs -f log-anomaly-ai-worker
   ```

3. **Check tRPC API**
   ```bash
   docker logs -f log-anomaly-trpc-api
   ```

4. **Generate Custom Logs**
   ```bash
   docker exec -it log-anomaly-generator sh
   node generate-logs.js --interval=500
   ```

## 🔍 How It Works

### Data Flow

1. **Log Collection**
   - All containers output logs to stdout/stderr
   - Docker forwards logs to Fluentd via log driver
   - Fluentd enriches logs with metadata (timestamp, source, container name)

2. **Log Storage**
   - Fluentd publishes logs to Redis Stream (`app-logs`)
   - Redis Stream provides persistent, ordered log queue
   - Messages are never lost, even if consumers are down

3. **AI Processing**
   - AI Worker reads from Redis Stream using consumer group
   - Each log is sent to Hugging Face Zero-Shot Classification API
   - Log is classified into one of 6 categories
   - Confidence score determines if it's an anomaly

4. **Anomaly Detection**
   - If log is classified as anomaly (SQLi, Error, Anomaly, etc.)
   - AI Worker publishes alert to Redis Pub/Sub (`alerts` channel)
   - Alert includes classification, confidence, and severity

5. **Real-Time Streaming**
   - tRPC API subscribes to Redis Pub/Sub
   - When alert arrives, it's immediately pushed to frontend
   - Frontend updates dashboard in real-time via WebSocket

6. **Dashboard Display**
   - Frontend displays anomaly cards with color coding
   - Statistics panel shows totals and breakdowns
   - All updates happen live with no page refresh

## 🎨 Dashboard Features

### Anomaly Cards
- 🎯 **Classification**: Type of anomaly detected
- 📊 **Confidence**: AI confidence score (0-100%)
- 🔥 **Severity**: Low, Medium, High, Critical
- 📝 **Log Message**: Original log text
- 📦 **Source**: Container that generated the log
- 🕐 **Timestamp**: When the log was created

### Statistics Panel
- 📝 **Total Logs**: All logs processed
- 🚨 **Anomalies Detected**: Count of anomalies
- 📈 **Anomaly Rate**: Percentage of logs that are anomalies
- 🎯 **Severity Breakdown**: Count by severity level
- 🏷️ **Top Classifications**: Most common anomaly types

## 🔐 Security Considerations

- Hugging Face API key stored in environment variables
- Redis is not exposed to host (internal network only)
- Nginx acts as security boundary
- No direct container-to-container access from outside
- WebSocket connections are proxied through Nginx

## 🐛 Troubleshooting

### Issue: Fluentd can't connect to Redis
**Solution**: Ensure Redis is healthy before starting Fluentd
```bash
docker-compose restart redis
docker-compose restart fluentd
```

### Issue: AI Worker not processing logs
**Solution**: Check Hugging Face API key and quota
```bash
docker logs log-anomaly-ai-worker
```

### Issue: Dashboard not showing anomalies
**Solution**: Check WebSocket connection
```bash
# Open browser console and look for WebSocket errors
# Check tRPC API logs
docker logs log-anomaly-trpc-api
```

### Issue: Model loading error (503)
**Solution**: Hugging Face models need warm-up time
```bash
# The AI worker will automatically retry
# Wait 1-2 minutes for model to load
```

## 📚 Technologies Used

- **Docker & Docker Compose**: Containerization
- **Nginx**: Reverse proxy and load balancer
- **Fluentd**: Log collection and forwarding
- **Redis**: Streams (persistent queue) + Pub/Sub (real-time)
- **tRPC**: Type-safe API with subscriptions
- **WebSocket**: Real-time bidirectional communication
- **Hugging Face**: Zero-shot text classification
- **Node.js**: Backend runtime
- **TypeScript**: Type-safe development
- **Next.js**: React framework for frontend
- **React**: UI library

## 📄 License

MIT License - feel free to use this project for learning and production!

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📞 Support

For issues and questions, please open a GitHub issue.

---

**Built with ❤️ using cutting-edge technologies for real-time AI-powered monitoring**
