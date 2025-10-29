# 📋 Pre-Launch Checklist

Use this checklist before launching the system for the first time.

## ✅ Prerequisites

- [ ] Docker is installed
  ```bash
  docker --version
  ```

- [ ] Docker Compose is installed
  ```bash
  docker-compose --version
  ```

- [ ] Docker daemon is running
  ```bash
  docker info
  ```

- [ ] Port 80 is available
  ```bash
  sudo lsof -i :80
  # Should show nothing or you can use a different port
  ```

- [ ] You have a Hugging Face account
  - [ ] Go to https://huggingface.co/join
  - [ ] Create an account (free)

- [ ] You have a Hugging Face API token
  - [ ] Go to https://huggingface.co/settings/tokens
  - [ ] Create a new token
  - [ ] Copy the token

## ✅ Project Files

- [ ] All directories exist:
  ```bash
  ls -la
  # Should see: ai-worker, fluentd, frontend, log-generator, nginx, trpc-api
  ```

- [ ] `.env` file is created and configured
  ```bash
  cp .env.example .env
  nano .env
  # Add your HUGGING_FACE_API_KEY
  ```

- [ ] Setup script is executable
  ```bash
  chmod +x setup.sh
  ```

## ✅ Configuration Verification

- [ ] Docker Compose file is valid
  ```bash
  docker-compose config
  # Should show no errors
  ```

- [ ] Environment variables are set
  ```bash
  cat .env | grep HUGGING_FACE_API_KEY
  # Should show your API key (not the placeholder)
  ```

- [ ] All Dockerfiles exist
  ```bash
  find . -name "Dockerfile" -type f
  # Should show 5 Dockerfiles
  ```

## ✅ First Launch

- [ ] Build all images
  ```bash
  docker-compose build
  # Wait for all services to build
  ```

- [ ] Start all services
  ```bash
  docker-compose up -d
  ```

- [ ] Wait 30 seconds for services to initialize
  ```bash
  sleep 30
  ```

- [ ] Check all services are running
  ```bash
  docker-compose ps
  # All services should show "Up"
  ```

## ✅ Service Health Checks

- [ ] Redis is healthy
  ```bash
  docker exec -it log-anomaly-redis redis-cli ping
  # Should return: PONG
  ```

- [ ] Fluentd is collecting logs
  ```bash
  docker logs --tail=10 log-anomaly-fluentd
  # Should show log forwarding activity
  ```

- [ ] Redis Stream has logs
  ```bash
  docker exec -it log-anomaly-redis redis-cli XLEN app-logs
  # Should return a number > 0
  ```

- [ ] AI Worker is processing
  ```bash
  docker logs --tail=20 log-anomaly-ai-worker | grep "Processing"
  # Should show log processing
  ```

- [ ] tRPC API is running
  ```bash
  docker logs --tail=10 log-anomaly-trpc-api | grep "listening"
  # Should show HTTP and WebSocket servers
  ```

- [ ] Frontend is accessible
  ```bash
  curl -I http://localhost
  # Should return HTTP 200 OK
  ```

- [ ] Nginx is routing correctly
  ```bash
  docker logs --tail=10 log-anomaly-nginx
  # Should show no errors
  ```

## ✅ Dashboard Verification

- [ ] Dashboard loads in browser
  - Open http://localhost
  - Page loads without errors

- [ ] Connection status shows "Connected"
  - Green dot next to "Connected" text

- [ ] Statistics panel is visible
  - Shows "Total Logs" count
  - Shows "Anomalies Detected" count
  - Shows "Anomaly Rate" percentage
  - Shows "Last Updated" timestamp

- [ ] Severity breakdown shows data
  - Critical, High, Medium, Low counts

- [ ] Browser console has no errors
  - Press F12
  - Check Console tab
  - Should see WebSocket connection message

## ✅ Functionality Tests

- [ ] Logs are being generated
  ```bash
  docker logs -f log-anomaly-generator
  # Should show logs being generated every few seconds
  ```

- [ ] Anomalies are being detected
  ```bash
  docker logs log-anomaly-ai-worker | grep "ANOMALY"
  # Should show anomaly detections
  ```

- [ ] Anomalies appear in dashboard
  - Wait 1-2 minutes for first anomalies
  - Refresh browser if needed
  - Should see anomaly cards appearing

- [ ] Real-time updates work
  - Keep dashboard open
  - New anomalies appear automatically
  - No page refresh needed

- [ ] Classification breakdown updates
  - Statistics panel shows various types
  - Numbers increase over time

## ✅ Performance Check

- [ ] CPU usage is reasonable
  ```bash
  docker stats --no-stream
  # No container should use > 50% CPU consistently
  ```

- [ ] Memory usage is acceptable
  ```bash
  docker stats --no-stream
  # Total memory < 2GB for all containers
  ```

- [ ] Redis memory is healthy
  ```bash
  docker exec -it log-anomaly-redis redis-cli INFO memory | grep used_memory_human
  # Should be < 100MB initially
  ```

- [ ] No error messages in logs
  ```bash
  docker-compose logs | grep -i error
  # Should show minimal errors (or model loading messages)
  ```

## ✅ Common Issues Resolved

- [ ] If port 80 is busy:
  - Modify `docker-compose.yml` nginx ports to `8080:80`
  - Update `NEXT_PUBLIC_API_URL` in `.env` to `http://localhost:8080`

- [ ] If model loading takes long:
  - Wait 2-3 minutes on first run
  - Check AI worker logs for "Model is loading" message
  - This is normal behavior

- [ ] If WebSocket fails:
  - Check browser console for errors
  - Restart nginx: `docker-compose restart nginx`
  - Check Nginx logs: `docker logs log-anomaly-nginx`

- [ ] If no anomalies appear:
  - Verify API key is correct in `.env`
  - Check AI worker logs for errors
  - Wait 2-3 minutes for processing

## ✅ Production Readiness

- [ ] All services restart automatically
  ```yaml
  # In docker-compose.yml, all services have:
  restart: unless-stopped
  ```

- [ ] Environment variables are documented
  - See `.env.example`

- [ ] Error handling is implemented
  - Check AI worker reconnection logic
  - Check tRPC graceful shutdown

- [ ] Monitoring is possible
  - `docker-compose logs`
  - `docker stats`
  - Redis CLI commands

## ✅ Documentation

- [ ] README.md is complete and readable
- [ ] QUICKSTART.md explains setup process
- [ ] TROUBLESHOOTING.md covers common issues
- [ ] PROJECT_STRUCTURE.md shows architecture
- [ ] IMPLEMENTATION_SUMMARY.md lists features

## ✅ Optional Enhancements

- [ ] Scale AI workers for performance
  ```bash
  docker-compose up --scale ai-worker=3
  ```

- [ ] Adjust log generation rate
  - Modify `docker-compose.yml` log-generator command

- [ ] Enable HTTPS (production)
  - Add SSL certificates to Nginx
  - Update configuration

- [ ] Add authentication (production)
  - Implement JWT in tRPC
  - Add login page to frontend

## 🎉 Ready to Launch!

If all checkboxes are ✅, your system is ready to use!

### Quick Commands Reference

```bash
# Start system
docker-compose up -d

# View logs
docker-compose logs -f

# Check status
docker-compose ps

# Stop system
docker-compose down

# Restart service
docker-compose restart ai-worker

# Scale workers
docker-compose up --scale ai-worker=3

# Check Redis
docker exec -it log-anomaly-redis redis-cli XLEN app-logs

# Access dashboard
open http://localhost
```

## 📞 Need Help?

If any checkbox is ❌, check:
1. **TROUBLESHOOTING.md** - Common issues and solutions
2. **README.md** - Full documentation
3. **Docker logs** - `docker-compose logs [service-name]`

---

**✨ Happy anomaly detecting!**
