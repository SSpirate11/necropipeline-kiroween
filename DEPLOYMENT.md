# NecroPipeline Deployment Guide 🚀

This guide covers deploying NecroPipeline to production environments.

## Table of Contents

- [Docker Deployment](#docker-deployment)
- [Cloud Platforms](#cloud-platforms)
- [Environment Configuration](#environment-configuration)
- [Database Management](#database-management)
- [Monitoring and Logging](#monitoring-and-logging)
- [Security Best Practices](#security-best-practices)
- [Scaling Considerations](#scaling-considerations)

## Docker Deployment

### Basic Docker Setup

Create a `Dockerfile`:

```dockerfile
FROM node:18-alpine

# Install build dependencies
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --production

# Copy application code
COPY . .

# Build TypeScript
RUN npm run build

# Create data directory
RUN mkdir -p /app/data

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["npm", "start"]
```

### Docker Compose

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  necropipeline:
    build: .
    container_name: necropipeline
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - GITHUB_TOKEN=${GITHUB_TOKEN}
      - WEBHOOK_SECRET=${WEBHOOK_SECRET}
      - DATABASE_PATH=/app/data/necropipeline.db
      - LOG_LEVEL=info
      - NODE_ENV=production
    volumes:
      - necro-data:/app/data
      - necro-logs:/app/logs
    networks:
      - necro-network
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

volumes:
  necro-data:
    driver: local
  necro-logs:
    driver: local

networks:
  necro-network:
    driver: bridge
```

### Build and Run

```bash
# Build image
docker build -t necropipeline:latest .

# Run container
docker run -d \
  --name necropipeline \
  -p 3000:3000 \
  -e GITHUB_TOKEN=ghp_xxx \
  -e WEBHOOK_SECRET=xxx \
  -v necro-data:/app/data \
  necropipeline:latest

# Or use docker-compose
docker-compose up -d
```

### Docker Commands

```bash
# View logs
docker logs -f necropipeline

# Restart container
docker restart necropipeline

# Stop container
docker stop necropipeline

# Remove container
docker rm necropipeline

# Execute commands in container
docker exec -it necropipeline sh
```

## Cloud Platforms

### AWS Deployment

#### Using AWS ECS (Elastic Container Service)

1. **Push image to ECR:**

```bash
# Authenticate to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 123456789.dkr.ecr.us-east-1.amazonaws.com

# Build and tag image
docker build -t necropipeline .
docker tag necropipeline:latest 123456789.dkr.ecr.us-east-1.amazonaws.com/necropipeline:latest

# Push to ECR
docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/necropipeline:latest
```

2. **Create ECS task definition:**

```json
{
  "family": "necropipeline",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "necropipeline",
      "image": "123456789.dkr.ecr.us-east-1.amazonaws.com/necropipeline:latest",
      "portMappings": [
        {
          "containerPort": 3000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "NODE_ENV",
          "value": "production"
        },
        {
          "name": "LOG_LEVEL",
          "value": "info"
        }
      ],
      "secrets": [
        {
          "name": "GITHUB_TOKEN",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789:secret:necro/github-token"
        },
        {
          "name": "WEBHOOK_SECRET",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789:secret:necro/webhook-secret"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/necropipeline",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      },
      "healthCheck": {
        "command": ["CMD-SHELL", "curl -f http://localhost:3000/health || exit 1"],
        "interval": 30,
        "timeout": 5,
        "retries": 3,
        "startPeriod": 60
      }
    }
  ]
}
```

3. **Create ECS service with Application Load Balancer**

#### Using AWS Lambda (Serverless)

For webhook-only mode, you can deploy as a Lambda function:

```bash
# Install serverless framework
npm install -g serverless

# Create serverless.yml
cat > serverless.yml << 'EOF'
service: necropipeline

provider:
  name: aws
  runtime: nodejs18.x
  region: us-east-1
  environment:
    GITHUB_TOKEN: ${env:GITHUB_TOKEN}
    WEBHOOK_SECRET: ${env:WEBHOOK_SECRET}
    DATABASE_PATH: /tmp/necropipeline.db

functions:
  webhook:
    handler: dist/lambda.handler
    events:
      - http:
          path: api/webhook
          method: post
    timeout: 30
    memorySize: 512

plugins:
  - serverless-offline
EOF

# Deploy
serverless deploy
```

### Google Cloud Platform

#### Using Cloud Run

```bash
# Build and push to GCR
gcloud builds submit --tag gcr.io/PROJECT_ID/necropipeline

# Deploy to Cloud Run
gcloud run deploy necropipeline \
  --image gcr.io/PROJECT_ID/necropipeline \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production \
  --set-secrets GITHUB_TOKEN=necro-github-token:latest,WEBHOOK_SECRET=necro-webhook-secret:latest \
  --port 3000 \
  --memory 1Gi \
  --cpu 1 \
  --min-instances 1 \
  --max-instances 10
```

### Azure

#### Using Azure Container Instances

```bash
# Create resource group
az group create --name necropipeline-rg --location eastus

# Create container
az container create \
  --resource-group necropipeline-rg \
  --name necropipeline \
  --image necropipeline:latest \
  --dns-name-label necropipeline \
  --ports 3000 \
  --environment-variables \
    NODE_ENV=production \
    LOG_LEVEL=info \
  --secure-environment-variables \
    GITHUB_TOKEN=$GITHUB_TOKEN \
    WEBHOOK_SECRET=$WEBHOOK_SECRET \
  --cpu 1 \
  --memory 1
```

### Heroku

```bash
# Login to Heroku
heroku login

# Create app
heroku create necropipeline

# Set environment variables
heroku config:set GITHUB_TOKEN=ghp_xxx
heroku config:set WEBHOOK_SECRET=xxx
heroku config:set NODE_ENV=production

# Deploy
git push heroku main

# Scale
heroku ps:scale web=1

# View logs
heroku logs --tail
```

### DigitalOcean App Platform

Create `app.yaml`:

```yaml
name: necropipeline
services:
  - name: web
    github:
      repo: yourusername/necropipeline
      branch: main
      deploy_on_push: true
    build_command: npm run build
    run_command: npm start
    environment_slug: node-js
    instance_count: 1
    instance_size_slug: basic-xxs
    http_port: 3000
    health_check:
      http_path: /health
    envs:
      - key: NODE_ENV
        value: production
      - key: GITHUB_TOKEN
        value: ${GITHUB_TOKEN}
        type: SECRET
      - key: WEBHOOK_SECRET
        value: ${WEBHOOK_SECRET}
        type: SECRET
```

Deploy:

```bash
doctl apps create --spec app.yaml
```

## Environment Configuration

### Production Environment Variables

```bash
# Required
GITHUB_TOKEN=ghp_production_token
WEBHOOK_SECRET=production_webhook_secret

# Server
PORT=3000
NODE_ENV=production
LOG_LEVEL=warn

# Database
DATABASE_PATH=/var/lib/necropipeline/db.sqlite

# Monitoring
POLLING_ENABLED=false
POLLING_INTERVAL=60

# Performance
MAX_RETRIES=5
CIRCUIT_BREAKER_THRESHOLD=5
CIRCUIT_BREAKER_TIMEOUT=60000
```

### Staging Environment

```bash
# Required
GITHUB_TOKEN=ghp_staging_token
WEBHOOK_SECRET=staging_webhook_secret

# Server
PORT=3000
NODE_ENV=staging
LOG_LEVEL=info

# Database
DATABASE_PATH=/var/lib/necropipeline/staging.db

# Monitoring
POLLING_ENABLED=true
POLLING_INTERVAL=120
```

## Database Management

### Backup Strategy

```bash
#!/bin/bash
# backup-db.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/necropipeline"
DB_PATH="/var/lib/necropipeline/db.sqlite"

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup database
sqlite3 $DB_PATH ".backup '$BACKUP_DIR/necropipeline_$DATE.db'"

# Compress backup
gzip $BACKUP_DIR/necropipeline_$DATE.db

# Delete backups older than 30 days
find $BACKUP_DIR -name "*.db.gz" -mtime +30 -delete

echo "Backup completed: necropipeline_$DATE.db.gz"
```

Schedule with cron:

```bash
# Run daily at 2 AM
0 2 * * * /usr/local/bin/backup-db.sh
```

### Database Migration

```bash
# Export data from old database
sqlite3 old.db .dump > dump.sql

# Import to new database
sqlite3 new.db < dump.sql

# Verify
sqlite3 new.db "SELECT COUNT(*) FROM failure_events;"
```

### Database Optimization

```bash
# Vacuum database (reclaim space)
sqlite3 necropipeline.db "VACUUM;"

# Analyze database (update statistics)
sqlite3 necropipeline.db "ANALYZE;"

# Check integrity
sqlite3 necropipeline.db "PRAGMA integrity_check;"
```

## Monitoring and Logging

### Health Check Endpoint

```bash
# Check application health
curl http://localhost:3000/health

# Response
{
  "status": "healthy",
  "uptime": 3600,
  "database": "connected",
  "github": "authenticated",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Prometheus Metrics

```bash
# Metrics endpoint
curl http://localhost:3000/metrics

# Example metrics
necro_failures_total 42
necro_resurrections_total 38
necro_success_rate 0.90
necro_processing_time_avg 23.5
necro_api_requests_total{endpoint="/api/webhook"} 42
```

### Logging Configuration

```javascript
// Production logging (JSON format)
{
  "timestamp": "2024-01-01T00:00:00.000Z",
  "level": "info",
  "message": "Failure detected",
  "eventId": "evt_123",
  "repository": "org/repo",
  "workflow": "CI Tests"
}
```

### Log Aggregation

#### Using CloudWatch (AWS)

```bash
# Install CloudWatch agent
aws logs create-log-group --log-group-name /necropipeline/production

# Configure log streaming in application
```

#### Using Datadog

```bash
# Add Datadog agent to Docker
docker run -d \
  --name necropipeline \
  -e DD_API_KEY=xxx \
  -e DD_LOGS_ENABLED=true \
  -e DD_LOGS_CONFIG_CONTAINER_COLLECT_ALL=true \
  -v /var/run/docker.sock:/var/run/docker.sock:ro \
  necropipeline:latest
```

## Security Best Practices

### Secrets Management

**Never hardcode secrets!** Use environment variables or secret managers.

#### AWS Secrets Manager

```bash
# Store secrets
aws secretsmanager create-secret \
  --name necro/github-token \
  --secret-string "ghp_xxx"

# Retrieve in application
const token = await secretsManager.getSecretValue({
  SecretId: 'necro/github-token'
}).promise();
```

#### HashiCorp Vault

```bash
# Store secret
vault kv put secret/necropipeline github_token=ghp_xxx

# Retrieve in application
const secret = await vault.read('secret/necropipeline');
```

### Network Security

```bash
# Use HTTPS only
# Configure reverse proxy (nginx)
server {
    listen 443 ssl http2;
    server_name necropipeline.example.com;
    
    ssl_certificate /etc/ssl/certs/necropipeline.crt;
    ssl_certificate_key /etc/ssl/private/necropipeline.key;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Rate Limiting

```javascript
// Add rate limiting middleware
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

### Input Validation

```javascript
// Validate webhook signatures
import crypto from 'crypto';

function validateWebhookSignature(payload, signature, secret) {
  const hmac = crypto.createHmac('sha256', secret);
  const digest = 'sha256=' + hmac.update(payload).digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(digest)
  );
}
```

## Scaling Considerations

### Horizontal Scaling

For high-volume deployments:

1. **Use PostgreSQL instead of SQLite**
2. **Deploy multiple instances behind load balancer**
3. **Use Redis for caching and job queue**
4. **Implement distributed locking**

### Performance Optimization

```bash
# Enable Node.js clustering
NODE_OPTIONS="--max-old-space-size=2048" npm start

# Use PM2 for process management
pm2 start dist/index.js -i max --name necropipeline
```

### Database Scaling

```sql
-- Add indexes for common queries
CREATE INDEX idx_failure_events_repo ON failure_events(repository);
CREATE INDEX idx_failure_events_time ON failure_events(failure_time);
CREATE INDEX idx_failure_events_status ON failure_events(status);
CREATE INDEX idx_parsed_failures_type ON parsed_failures(failure_type);
```

### Caching Strategy

```javascript
// Cache GitHub API responses
import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 300 }); // 5 minutes

async function getWorkflowRun(runId) {
  const cached = cache.get(`run_${runId}`);
  if (cached) return cached;
  
  const run = await octokit.actions.getWorkflowRun({ runId });
  cache.set(`run_${runId}`, run);
  return run;
}
```

## Troubleshooting Production Issues

### High Memory Usage

```bash
# Check memory usage
docker stats necropipeline

# Increase memory limit
docker update --memory 2g necropipeline
```

### Database Locked

```bash
# Check for long-running queries
sqlite3 necropipeline.db "PRAGMA busy_timeout = 5000;"

# Enable WAL mode
sqlite3 necropipeline.db "PRAGMA journal_mode=WAL;"
```

### GitHub API Rate Limiting

```bash
# Check rate limit status
curl -H "Authorization: token $GITHUB_TOKEN" \
  https://api.github.com/rate_limit

# Implement caching and conditional requests
```

## Rollback Procedure

```bash
# Docker rollback
docker pull necropipeline:previous
docker stop necropipeline
docker rm necropipeline
docker run -d --name necropipeline necropipeline:previous

# Kubernetes rollback
kubectl rollout undo deployment/necropipeline

# Restore database backup
gunzip necropipeline_20240101.db.gz
cp necropipeline_20240101.db /var/lib/necropipeline/db.sqlite
```

## Maintenance Windows

```bash
# Graceful shutdown
docker stop --time 30 necropipeline

# Perform maintenance
# - Database optimization
# - Log rotation
# - Backup verification

# Restart
docker start necropipeline
```

---

**🎃 Deploy with confidence! May your production be stable and your pipelines resurrected! 👻**
