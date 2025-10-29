# Troubleshooting Guide

## Common Issues and Solutions

### 1. Services Won't Start

#### Symptom
```bash
docker-compose up
# Error: Cannot start service...
```

#### Solutions

**Check Docker daemon:**
```bash
docker info
```

**Rebuild containers:**
```bash
docker-compose down
docker-compose build --no-cache
docker-compose up
```

**Check port conflicts:**
```bash
# Port 80 might be in use
sudo lsof -i :80
sudo systemctl stop apache2  # If Apache is running
```

---

### 2. Fluentd Can't Connect to Redis

#### Symptom
```
[error]: #0 unexpected error error_class=Redis::TimeoutError
```

#### Solutions

**Wait for Redis to be healthy:**
```bash
docker-compose restart redis
sleep 10
docker-compose restart fluentd
```

**Check Redis health:**
```bash
docker exec -it log-anomaly-redis redis-cli ping
# Should return: PONG
```

**Verify network:**
```bash
docker network ls
docker network inspect ngnix-app_log-anomaly-network
```

---

### 3. AI Worker Not Processing Logs

#### Symptom
- Dashboard shows no anomalies
- AI worker logs show no activity

#### Solutions

**Check Hugging Face API key:**
```bash
docker exec -it log-anomaly-ai-worker env | grep HUGGING
```

**Verify Redis Stream has data:**
```bash
docker exec -it log-anomaly-redis redis-cli
XLEN app-logs
XREAD COUNT 5 STREAMS app-logs 0
```

**Check AI worker logs:**
```bash
docker logs -f log-anomaly-ai-worker
```

**Test Hugging Face API:**
```bash
curl -X POST https://api-inference.huggingface.co/models/facebook/bart-large-mnli \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"inputs": "Test log message", "parameters": {"candidate_labels": ["Normal", "Error"]}}'
```

---

### 4. Model Loading Error (503)

#### Symptom
```
[AI Worker] Model is loading, retrying...
```

#### Explanation
Hugging Face models need to "warm up" when first accessed. This is normal.

#### Solutions

**Wait 1-2 minutes** - The AI worker will automatically retry

**Check model status:**
```bash
docker logs log-anomaly-ai-worker | grep "Model"
```

**Use a different model** (edit `ai-worker/src/index.ts`):
```typescript
// Replace with a smaller, faster model
const response = await fetch(
  'https://api-inference.huggingface.co/models/distilbert-base-uncased-mnli',
  // ...
);
```

---

### 5. WebSocket Connection Failed

#### Symptom
- Browser console: `WebSocket connection failed`
- Dashboard shows "Disconnected"

#### Solutions

**Check tRPC WebSocket server:**
```bash
docker logs log-anomaly-trpc-api | grep "WebSocket"
```

**Verify Nginx WebSocket config:**
```bash
docker exec -it log-anomaly-nginx cat /etc/nginx/nginx.conf | grep -A 5 "location /ws"
```

**Test WebSocket manually:**
```javascript
// In browser console
const ws = new WebSocket('ws://localhost/ws');
ws.onopen = () => console.log('Connected!');
ws.onerror = (err) => console.error('Error:', err);
```

**Restart Nginx:**
```bash
docker-compose restart nginx
```

---

### 6. No Logs Being Generated

#### Symptom
- Redis Stream is empty
- No anomalies detected

#### Solutions

**Check log generator:**
```bash
docker logs log-anomaly-generator
```

**Manually generate logs:**
```bash
docker exec -it log-anomaly-generator node generate-logs.js --interval=1000
```

**Check Fluentd:**
```bash
docker logs log-anomaly-fluentd | tail -50
```

**Test log forwarding:**
```bash
docker exec -it log-anomaly-nginx sh -c "echo 'Test log message' >&2"
# Then check Redis
docker exec -it log-anomaly-redis redis-cli XLEN app-logs
```

---

### 7. Frontend Build Errors

#### Symptom
```
Module not found: Can't resolve '@trpc/client'
```

#### Solutions

**Rebuild frontend:**
```bash
docker-compose down frontend
docker-compose build --no-cache frontend
docker-compose up frontend
```

**Check package.json:**
```bash
docker exec -it log-anomaly-frontend cat package.json
```

**Manual dependency install:**
```bash
cd frontend
npm install
npm run build
```

---

### 8. Redis Memory Issues

#### Symptom
```
OOM command not allowed when used memory > 'maxmemory'
```

#### Solutions

**Check Redis memory:**
```bash
docker exec -it log-anomaly-redis redis-cli INFO memory
```

**Increase Redis memory** (docker-compose.yml):
```yaml
redis:
  command: redis-server --appendonly yes --maxmemory 512mb --maxmemory-policy allkeys-lru
```

**Trim old logs:**
```bash
docker exec -it log-anomaly-redis redis-cli
XTRIM app-logs MAXLEN ~ 10000  # Keep last 10k logs
```

---

### 9. High CPU Usage

#### Symptom
System becomes slow, Docker uses excessive CPU

#### Solutions

**Check container stats:**
```bash
docker stats
```

**Reduce log generation rate:**
```yaml
# docker-compose.yml
log-generator:
  command: ["node", "generate-logs.js", "--interval=5000"]  # 5 seconds
```

**Limit AI worker processing:**
```typescript
// ai-worker/src/index.ts
const results = await this.redis.xreadgroup(
  'GROUP',
  this.consumerGroup,
  this.consumerName,
  'BLOCK',
  5000,
  'COUNT',
  5,  // Reduce from 10 to 5
  'STREAMS',
  this.streamName,
  '>'
);
```

---

### 10. Permission Denied Errors

#### Symptom
```
Error: EACCES: permission denied
```

#### Solutions

**Fix file permissions:**
```bash
sudo chown -R $USER:$USER .
chmod +x setup.sh
```

**Run with sudo (not recommended):**
```bash
sudo docker-compose up
```

**Add user to docker group:**
```bash
sudo usermod -aG docker $USER
newgrp docker
```

---

## Diagnostic Commands

### Check All Container Status
```bash
docker-compose ps
```

### View All Logs
```bash
docker-compose logs
```

### View Specific Service Logs
```bash
docker logs -f log-anomaly-ai-worker
docker logs -f log-anomaly-trpc-api
docker logs -f log-anomaly-frontend
```

### Check Redis Data
```bash
docker exec -it log-anomaly-redis redis-cli

# Inside redis-cli:
XLEN app-logs                    # Number of logs in stream
XINFO STREAM app-logs            # Stream information
XINFO GROUPS app-logs            # Consumer group info
PUBSUB CHANNELS                  # Active Pub/Sub channels
```

### Check Network Connectivity
```bash
docker network inspect ngnix-app_log-anomaly-network
```

### Test Container Networking
```bash
# From tRPC container, ping Redis
docker exec -it log-anomaly-trpc-api ping redis

# From AI worker, ping Redis
docker exec -it log-anomaly-ai-worker ping redis
```

### Monitor Resource Usage
```bash
docker stats --no-stream
```

---

## Performance Tuning

### Increase AI Worker Instances
```bash
docker-compose up --scale ai-worker=3
```

### Adjust Redis Configuration
```yaml
redis:
  command: >
    redis-server
    --appendonly yes
    --maxmemory 1gb
    --maxmemory-policy allkeys-lru
    --save 900 1
    --save 300 10
```

### Optimize Fluentd Buffer
```xml
<!-- fluentd/conf/fluent.conf -->
<buffer>
  @type memory
  flush_interval 5s        # Increase from 1s
  chunk_limit_size 5M
  queue_limit_length 128
</buffer>
```

---

## Getting Help

### Check Logs First
```bash
docker-compose logs --tail=100 > debug.log
```

### Verify Configuration
```bash
# Check environment variables
docker-compose config

# Validate docker-compose.yml
docker-compose config --quiet
```

### Clean Slate (Nuclear Option)
```bash
docker-compose down -v
docker system prune -a
docker volume prune
docker-compose up --build
```

---

## Still Having Issues?

1. **Check the README.md** for setup instructions
2. **Review logs** with `docker-compose logs`
3. **Verify environment variables** in `.env`
4. **Test each component** individually
5. **Open a GitHub issue** with logs and error messages
