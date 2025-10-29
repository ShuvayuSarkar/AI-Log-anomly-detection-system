# Project Structure

```
ngnix-app/
├── .env.example                    # Environment variables template
├── .gitignore                      # Git ignore rules
├── docker-compose.yml              # Docker Compose configuration
├── setup.sh                        # Quick setup script
├── README.md                       # Complete documentation
│
├── fluentd/                        # Log collection service
│   ├── Dockerfile                  # Fluentd container build
│   └── conf/
│       └── fluent.conf             # Fluentd configuration
│
├── ai-worker/                      # AI anomaly detection worker
│   ├── Dockerfile                  # AI worker container build
│   ├── package.json                # Node.js dependencies
│   ├── tsconfig.json               # TypeScript configuration
│   └── src/
│       └── index.ts                # Main worker logic with HuggingFace
│
├── trpc-api/                       # tRPC API server
│   ├── Dockerfile                  # API server container build
│   ├── package.json                # Node.js dependencies
│   ├── tsconfig.json               # TypeScript configuration
│   └── src/
│       └── index.ts                # tRPC routes and WebSocket subscriptions
│
├── frontend/                       # Next.js frontend dashboard
│   ├── Dockerfile                  # Frontend container build
│   ├── package.json                # React/Next.js dependencies
│   ├── tsconfig.json               # TypeScript configuration
│   ├── next.config.js              # Next.js configuration
│   └── src/
│       ├── app/
│       │   ├── layout.tsx          # Root layout component
│       │   ├── page.tsx            # Main dashboard page
│       │   ├── globals.css         # Global styles
│       │   └── page.module.css     # Page-specific styles
│       ├── components/
│       │   ├── AnomalyCard.tsx             # Anomaly display card
│       │   ├── AnomalyCard.module.css      # Card styles
│       │   ├── StatisticsPanel.tsx         # Stats display panel
│       │   └── StatisticsPanel.module.css  # Panel styles
│       ├── utils/
│       │   └── trpc.ts             # tRPC client configuration
│       └── types/
│           └── index.ts            # TypeScript type definitions
│
├── nginx/                          # Nginx reverse proxy
│   └── nginx.conf                  # Nginx configuration with WebSocket
│
└── log-generator/                  # Test log generator
    ├── Dockerfile                  # Generator container build
    ├── package.json                # Node.js configuration
    └── generate-logs.js            # Log generation script
```

## Component Relationships

```
┌─────────────────────────────────────────────────────────────────┐
│                         Docker Compose                           │
│                                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │ Fluentd  │  │  Redis   │  │AI Worker │  │  tRPC    │       │
│  │  (Log    │  │ (Stream  │  │(HuggingFa│  │  (API +  │       │
│  │Collector)│  │ + PubSub)│  │ce API)   │  │WebSocket)│       │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘       │
│       ▲              │              ▲              │             │
│       │              │              │              │             │
│  ┌────┴────┐    ┌───┴───┐     ┌───┴───┐     ┌────┴────┐       │
│  │  Nginx  │    │Frontend│     │  Log  │     │  All    │       │
│  │ (Proxy) │    │(Next.js│     │Genera │     │Container│       │
│  │         │    │)       │     │ tor   │     │ Logs    │       │
│  └─────────┘    └────────┘     └───────┘     └─────────┘       │
│       ▲                                                          │
└───────┼──────────────────────────────────────────────────────────┘
        │
        ▼
   [Browser at http://localhost]
```

## Data Flow

1. **Log Generation** → All containers output logs to stdout
2. **Log Collection** → Fluentd collects and forwards to Redis Stream
3. **AI Processing** → AI Worker consumes from stream, classifies with HuggingFace
4. **Alert Publishing** → Anomalies published to Redis Pub/Sub
5. **Real-Time Streaming** → tRPC API streams to frontend via WebSocket
6. **Dashboard Display** → React components render live anomalies

## Key Files

### Configuration
- `docker-compose.yml` - Orchestrates all services
- `.env` - Environment variables (API keys, ports)
- `nginx/nginx.conf` - Reverse proxy and WebSocket routing
- `fluentd/conf/fluent.conf` - Log collection rules

### Backend Logic
- `ai-worker/src/index.ts` - AI classification engine
- `trpc-api/src/index.ts` - API server with subscriptions

### Frontend
- `frontend/src/app/page.tsx` - Main dashboard
- `frontend/src/utils/trpc.ts` - tRPC client with WebSocket
- `frontend/src/components/*` - Reusable UI components

### Testing
- `log-generator/generate-logs.js` - Simulates various log types
