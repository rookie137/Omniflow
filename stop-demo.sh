#!/bin/bash

# Omni-Flow Demo Stop Script
# This script stops all demo services

echo "🛑 Stopping Omni-Flow Demo..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to stop process by PID file
stop_service() {
    local service_name="$1"
    local pid_file="$2"
    
    if [ -f "$pid_file" ]; then
        local pid=$(cat "$pid_file")
        if kill -0 "$pid" 2>/dev/null; then
            echo "Stopping $service_name (PID: $pid)..."
            kill "$pid" 2>/dev/null
            sleep 2
            
            # Force kill if still running
            if kill -0 "$pid" 2>/dev/null; then
                echo "Force stopping $service_name..."
                kill -9 "$pid" 2>/dev/null
            fi
            
            echo -e "${GREEN}✓ $service_name stopped${NC}"
        else
            echo -e "${YELLOW}⚠ $service_name was not running${NC}"
        fi
        rm "$pid_file"
    else
        echo -e "${YELLOW}⚠ $service_name PID file not found${NC}"
    fi
}

# Stop server
stop_service "Server" "server.pid"

# Stop client
stop_service "Client" "client.pid"

# Kill any remaining Node.js processes on ports 3000 and 3001
echo "Cleaning up any remaining processes..."

# Kill processes on port 3001 (server)
if lsof -ti:3001 >/dev/null 2>&1; then
    echo "Killing processes on port 3001..."
    lsof -ti:3001 | xargs kill -9 2>/dev/null || true
fi

# Kill processes on port 3000 (client)
if lsof -ti:3000 >/dev/null 2>&1; then
    echo "Killing processes on port 3000..."
    lsof -ti:3000 | xargs kill -9 2>/dev/null || true
fi

echo -e "${GREEN}✓ All services stopped${NC}"
echo ""
echo "To restart the demo, run: ./setup-demo.sh"
