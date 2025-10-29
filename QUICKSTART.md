# 🚀 Quick Start Guide

Get the Real-Time AI Log Anomaly Detection system running in **5 minutes**!

## Prerequisites Checklist

- [ ] Docker installed and running
- [ ] Docker Compose installed
- [ ] Port 80 available
- [ ] Internet connection (for Hugging Face API)

## Step-by-Step Setup

### 1. Get Your Hugging Face API Key

1. Go to https://huggingface.co/settings/tokens
2. Click "New token"
3. Give it a name like "log-anomaly-detection"
4. Click "Generate token"
5. **Copy the token** - you'll need it in the next step

### 2. Configure Environment

```bash
# Copy the example environment file
cp .env.example .env

# Edit the .env file and add your API key
nano .env
```

Replace this line:
```
HUGGING_FACE_API_KEY=your_hugging_face_api_key_here
```

With your actual API key:
```
HUGGING_FACE_API_KEY=hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Save and exit (Ctrl+X, then Y, then Enter)

### 3. Run the Setup Script

```bash
# Make the script executable (if not already)
chmod +x setup.sh

# Run the setup
./setup.sh
```

**OR** manually with Docker Compose:

```bash
# Build all containers
docker-compose build

# Start all services
docker-compose up -d

# Check status
docker-compose ps
```

### 4. Access the Dashboard

Open your browser to:
```
http://localhost
```

You should see the live anomaly detection dashboard!

## What You Should See

### ✅ Dashboard
- Connection status: **Connected** (green dot)
- Statistics panel showing log counts
- Live anomaly feed (may take 1-2 minutes for first anomalies)

### ✅ Console Output
```bash
docker-compose ps
```

All services should show "Up":
```
NAME                        STATUS
log-anomaly-ai-worker       Up
log-anomaly-fluentd         Up
log-anomaly-frontend        Up
log-anomaly-generator       Up
log-anomaly-nginx           Up
log-anomaly-redis           Up (healthy)
log-anomaly-trpc-api        Up
```

## Verify It's Working

### Check Redis Stream
```bash
docker exec -it log-anomaly-redis redis-cli XLEN app-logs
```
Should show a number > 0 (logs are being collected)

### Check AI Worker
```bash
docker logs --tail=20 log-anomaly-ai-worker
```
Should show logs being processed

### Check for Anomalies
```bash
docker logs --tail=20 log-anomaly-ai-worker | grep "ANOMALY"
```
Should show detected anomalies

## First-Time Setup Notes

### ⏳ Model Loading (1-2 minutes)
The first time you run the system, Hugging Face needs to load the AI model. You may see:
```
[AI Worker] Model is loading, retrying...
```
This is **normal**. Wait 1-2 minutes.

### 🔄 Initial Log Processing
It takes a few seconds for:
1. Log generator to start producing logs
2. Fluentd to collect and forward them
3. AI worker to classify them
4. Dashboard to display anomalies

Be patient for the first 30-60 seconds.

## Common First-Time Issues

### ❌ Port 80 Already in Use

**Error:**
```
Error: bind: address already in use
```

**Solution:**
```bash
# Check what's using port 80
sudo lsof -i :80

# Stop Apache (if running)
sudo systemctl stop apache2

# Or change Nginx port in docker-compose.yml
nginx:
  ports:
    - "8080:80"  # Use port 8080 instead

# Then access: http://localhost:8080
```

### ❌ Docker Not Running

**Error:**
```
Cannot connect to the Docker daemon
```

**Solution:**
```bash
# Start Docker
sudo systemctl start docker

# Or on Ubuntu/Debian
sudo service docker start
```

### ❌ Missing API Key

**Error:**
Dashboard shows "Disconnected" and AI worker logs show API errors

**Solution:**
1. Check your .env file has the correct API key
2. Restart the AI worker:
```bash
docker-compose restart ai-worker
```

## Next Steps

### 📊 Monitor the System
```bash
# View all logs
docker-compose logs -f

# View specific service
docker logs -f log-anomaly-ai-worker

# Check statistics
docker stats
```

### 🔧 Customize Log Generation
```bash
# Edit docker-compose.yml
# Change log-generator interval:
log-generator:
  command: ["node", "generate-logs.js", "--interval=1000"]  # 1 second
```

### 📈 Scale AI Workers
```bash
# Run 3 AI workers for faster processing
docker-compose up --scale ai-worker=3
```

### 🛑 Stop the System
```bash
# Stop all services
docker-compose down

# Stop and remove volumes (clean slate)
docker-compose down -v
```

## Useful Commands

### View Dashboard
```bash
open http://localhost  # macOS
xdg-open http://localhost  # Linux
```

### Check Redis
```bash
docker exec -it log-anomaly-redis redis-cli
# Inside redis-cli:
XLEN app-logs          # Number of logs
XINFO STREAM app-logs  # Stream info
```

### Restart Services
```bash
docker-compose restart
```

### View Logs
```bash
docker-compose logs -f --tail=50
```

## Success Criteria

✅ All 7 containers running  
✅ Dashboard accessible at http://localhost  
✅ Connection status shows "Connected"  
✅ Statistics show logs being processed  
✅ Anomaly cards appear in the feed  
✅ No error messages in logs  

## Need Help?

- 📖 Read the [README.md](README.md) for detailed documentation
- 🔧 Check [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for common issues
- 🏗️ See [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) for architecture

## Demo Video

Want to see what it should look like? The dashboard should show:

1. **Header** with "Connected" status
2. **Statistics Panel** with 4 cards (Total Logs, Anomalies, Anomaly Rate, Last Updated)
3. **Severity Breakdown** chart
4. **Top Classifications** list
5. **Live Anomaly Feed** with color-coded cards appearing in real-time

Anomalies appear with:
- 🔴 Red border: Critical
- 🟠 Orange border: High
- 🟡 Yellow border: Medium
- 🟢 Green border: Low

---

**🎉 Congratulations!** You now have a fully functional AI-powered log anomaly detection system running!
