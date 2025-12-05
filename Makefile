.PHONY: help dev start stop clean restart logs install test

help:
	@echo "NecroPipeline - Makefile Commands"
	@echo "=================================="
	@echo "make dev        - Start both backend and frontend in development mode"
	@echo "make start      - Start services in background"
	@echo "make stop       - Stop all running services"
	@echo "make restart    - Restart all services"
	@echo "make clean      - Stop services and clean database"
	@echo "make logs       - Tail backend logs"
	@echo "make install    - Install all dependencies"
	@echo "make test       - Run tests"

# Install dependencies for both backend and frontend
install:
	@echo "📦 Installing backend dependencies..."
	npm install
	@echo "📦 Installing frontend dependencies..."
	cd frontend && npm install
	@echo "✅ All dependencies installed"

# Start both services in development mode (foreground)
dev:
	@echo "🚀 Starting NecroPipeline..."
	@make -j2 dev-backend dev-frontend

# Start backend in foreground
dev-backend:
	@echo "🔧 Starting backend on ports 3000 (webhook) and 3001 (API)..."
	npm run dev

# Start frontend in foreground
dev-frontend:
	@echo "🎨 Starting frontend on port 3002..."
	cd frontend && npm run dev

# Start both services in background
start:
	@echo "🚀 Starting NecroPipeline in background..."
	@make stop-quiet || true
	@echo "🔍 Checking ports..."
	@lsof -ti:3000 | xargs kill -9 2>/dev/null || true
	@lsof -ti:3001 | xargs kill -9 2>/dev/null || true
	@lsof -ti:3002 | xargs kill -9 2>/dev/null || true
	@sleep 1
	@echo "🔧 Starting backend..."
	@nohup npm run dev > necropipeline.log 2>&1 & echo $$! > .backend.pid
	@sleep 3
	@echo "🎨 Starting frontend..."
	@cd frontend && nohup npm run dev > ../frontend.log 2>&1 & echo $$! > ../.frontend.pid
	@sleep 2
	@echo "✅ Services started!"
	@echo "📊 Backend API: http://localhost:3001/api/failures"
	@echo "🎨 Frontend: http://localhost:3002"
	@echo "📡 Webhook: http://localhost:3000/webhook/github"
	@echo ""
	@echo "📝 Logs:"
	@echo "   Backend: tail -f necropipeline.log"
	@echo "   Frontend: tail -f frontend.log"

# Stop all services
stop:
	@echo "🛑 Stopping all services..."
	@if [ -f .backend.pid ]; then kill `cat .backend.pid` 2>/dev/null || true; rm .backend.pid; fi
	@if [ -f .frontend.pid ]; then kill `cat .frontend.pid` 2>/dev/null || true; rm .frontend.pid; fi
	@pkill -f "tsx watch" || true
	@pkill -f "vite" || true
	@sleep 1
	@echo "✅ All services stopped"

# Stop quietly (no output)
stop-quiet:
	@if [ -f .backend.pid ]; then kill `cat .backend.pid` 2>/dev/null || true; rm .backend.pid; fi
	@if [ -f .frontend.pid ]; then kill `cat .frontend.pid` 2>/dev/null || true; rm .frontend.pid; fi
	@pkill -f "tsx watch" 2>/dev/null || true
	@pkill -f "vite" 2>/dev/null || true

# Restart services
restart: stop start

# Clean everything (stop services, remove database, logs)
clean:
	@echo "🧹 Cleaning up..."
	@make stop
	@rm -f data/necropipeline.db
	@rm -f necropipeline.log frontend.log
	@rm -f .backend.pid .frontend.pid
	@echo "✅ Cleanup complete"

# Clean and start fresh
fresh: clean start

# Tail backend logs
logs:
	@if [ -f necropipeline.log ]; then \
		tail -f necropipeline.log; \
	else \
		echo "❌ No log file found. Start services first with 'make start'"; \
	fi

# Tail frontend logs
logs-frontend:
	@if [ -f frontend.log ]; then \
		tail -f frontend.log; \
	else \
		echo "❌ No frontend log file found. Start services first with 'make start'"; \
	fi

# Run tests
test:
	@echo "🧪 Running tests..."
	npm test

# Check service status
status:
	@echo "📊 Service Status:"
	@echo "=================="
	@if pgrep -f "tsx watch" > /dev/null; then \
		echo "✅ Backend: Running (PID: `pgrep -f 'tsx watch'`)"; \
	else \
		echo "❌ Backend: Not running"; \
	fi
	@if pgrep -f "vite" > /dev/null; then \
		echo "✅ Frontend: Running (PID: `pgrep -f 'vite'`)"; \
	else \
		echo "❌ Frontend: Not running"; \
	fi
	@echo ""
	@echo "🌐 Endpoints:"
	@echo "   API: http://localhost:3001/api/failures"
	@echo "   Dashboard: http://localhost:3002"
	@echo "   Webhook: http://localhost:3000/webhook/github"

# Clean GitHub PRs and branches for demo repos
clean-prs:
	@echo "🧹 Cleaning GitHub PRs and branches..."
	@bash -c 'TOKEN=$$(grep GITHUB_TOKEN .env | cut -d= -f2); \
	for repo in lint-demo test-demo syntax-demo simple-demo; do \
		echo "Cleaning SSpirate11/$$repo..."; \
		curl -s -H "Authorization: token $$TOKEN" "https://api.github.com/repos/SSpirate11/$$repo/pulls?state=open" | \
		jq -r ".[].number" | while read pr; do \
			curl -s -X PATCH -H "Authorization: token $$TOKEN" \
				"https://api.github.com/repos/SSpirate11/$$repo/pulls/$$pr" \
				-d "{\"state\":\"closed\"}" > /dev/null; \
		done; \
		curl -s -H "Authorization: token $$TOKEN" "https://api.github.com/repos/SSpirate11/$$repo/branches" | \
		jq -r ".[].name" | grep "necro-fix" | while read branch; do \
			curl -s -X DELETE -H "Authorization: token $$TOKEN" \
				"https://api.github.com/repos/SSpirate11/$$repo/git/refs/heads/$$branch" > /dev/null; \
		done; \
	done'
	@echo "✅ GitHub cleanup complete"

# Full reset: clean PRs, database, and restart
reset: stop clean-prs
	@echo "🔄 Full reset..."
	@rm -f data/necropipeline.db
	@echo "✅ Reset complete. Run 'make start' to begin fresh"
