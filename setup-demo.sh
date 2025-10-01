#!/bin/bash

# Omni-Flow Demo Setup Script
# This script sets up the complete demo environment with sample data

set -e

echo "🚀 Setting up Omni-Flow Demo Environment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
DB_NAME="omniflow"
DB_USER="postgres"
DB_HOST="localhost"
DB_PORT="5432"

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check if PostgreSQL is running
check_postgres() {
    if command_exists pg_isready; then
        if pg_isready -h $DB_HOST -p $DB_PORT >/dev/null 2>&1; then
            echo -e "${GREEN}✓ PostgreSQL is running${NC}"
            return 0
        else
            echo -e "${RED}✗ PostgreSQL is not running${NC}"
            return 1
        fi
    else
        echo -e "${YELLOW}⚠ pg_isready not found, assuming PostgreSQL is running${NC}"
        return 0
    fi
}

# Function to check if database exists
database_exists() {
    if psql -h $DB_HOST -p $DB_PORT -U $DB_USER -lqt | cut -d \| -f 1 | grep -qw $DB_NAME; then
        return 0
    else
        return 1
    fi
}

# Function to create database
create_database() {
    echo "📊 Creating database '$DB_NAME'..."
    if createdb -h $DB_HOST -p $DB_PORT -U $DB_USER $DB_NAME 2>/dev/null; then
        echo -e "${GREEN}✓ Database created successfully${NC}"
    else
        echo -e "${YELLOW}⚠ Database may already exist${NC}"
    fi
}

# Function to run SQL file
run_sql_file() {
    local sql_file="$1"
    local description="$2"
    
    echo "📝 $description..."
    if psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f "$sql_file" >/dev/null 2>&1; then
        echo -e "${GREEN}✓ $description completed${NC}"
    else
        echo -e "${RED}✗ $description failed${NC}"
        return 1
    fi
}

# Function to install Node.js dependencies
install_dependencies() {
    echo "📦 Installing Node.js dependencies..."
    
    # Install server dependencies
    echo "Installing server dependencies..."
    cd server
    if npm install >/dev/null 2>&1; then
        echo -e "${GREEN}✓ Server dependencies installed${NC}"
    else
        echo -e "${RED}✗ Failed to install server dependencies${NC}"
        return 1
    fi
    
    # Install client dependencies
    echo "Installing client dependencies..."
    cd ../client
    if npm install >/dev/null 2>&1; then
        echo -e "${GREEN}✓ Client dependencies installed${NC}"
    else
        echo -e "${RED}✗ Failed to install client dependencies${NC}"
        return 1
    fi
    
    cd ..
}

# Function to start services
start_services() {
    echo "🌟 Starting Omni-Flow services..."
    
    # Start server in background
    echo "Starting server..."
    cd server
    npm run dev > ../logs/server.log 2>&1 &
    SERVER_PID=$!
    echo $SERVER_PID > ../server.pid
    cd ..
    
    # Wait for server to start
    echo "Waiting for server to start..."
    sleep 5
    
    # Check if server is running
    if curl -s http://localhost:3001/health >/dev/null 2>&1; then
        echo -e "${GREEN}✓ Server started successfully${NC}"
    else
        echo -e "${RED}✗ Server failed to start${NC}"
        return 1
    fi
    
    # Start client in background
    echo "Starting client..."
    cd client
    PORT=3000 npm start > ../logs/client.log 2>&1 &
    CLIENT_PID=$!
    echo $CLIENT_PID > ../client.pid
    cd ..
    
    echo -e "${GREEN}✓ Services started successfully${NC}"
    echo ""
    echo -e "${BLUE}🌐 Access your Omni-Flow demo at:${NC}"
    echo -e "   Frontend: ${YELLOW}http://localhost:3000${NC}"
    echo -e "   Backend API: ${YELLOW}http://localhost:3001${NC}"
    echo -e "   Health Check: ${YELLOW}http://localhost:3001/health${NC}"
}

# Main setup function
main() {
    echo "================================================"
    echo "🧪 Omni-Flow Demo Environment Setup"
    echo "================================================"
    echo ""
    
    # Check prerequisites
    echo "🔍 Checking prerequisites..."
    
    if ! command_exists node; then
        echo -e "${RED}✗ Node.js is not installed${NC}"
        echo "Please install Node.js v20 or higher from https://nodejs.org/"
        exit 1
    fi
    
    if ! command_exists npm; then
        echo -e "${RED}✗ npm is not installed${NC}"
        echo "Please install npm (usually comes with Node.js)"
        exit 1
    fi
    
    if ! command_exists psql; then
        echo -e "${RED}✗ PostgreSQL client is not installed${NC}"
        echo "Please install PostgreSQL from https://www.postgresql.org/download/"
        exit 1
    fi
    
    echo -e "${GREEN}✓ All prerequisites are installed${NC}"
    
    # Check PostgreSQL
    if ! check_postgres; then
        echo "Please start PostgreSQL and try again"
        echo ""
        echo "macOS: brew services start postgresql@15"
        echo "Linux: sudo systemctl start postgresql"
        echo "Windows: Start PostgreSQL service from Services panel"
        exit 1
    fi
    
    # Create logs directory
    mkdir -p logs
    
    # Database setup
    echo ""
    echo "🗄️  Setting up database..."
    
    if ! database_exists; then
        create_database
    else
        echo -e "${YELLOW}⚠ Database '$DB_NAME' already exists${NC}"
    fi
    
    # Run database schema
    if [ -f "server/database/schema.sql" ]; then
        run_sql_file "server/database/schema.sql" "Creating database schema"
    else
        echo -e "${RED}✗ Schema file not found${NC}"
        exit 1
    fi
    
    # Run sample data
    if [ -f "server/database/sample-data.sql" ]; then
        run_sql_file "server/database/sample-data.sql" "Loading sample data"
    else
        echo -e "${YELLOW}⚠ Sample data file not found, skipping${NC}"
    fi
    
    # Install dependencies
    echo ""
    install_dependencies
    
    # Environment setup
    echo ""
    echo "⚙️  Environment configuration..."
    if [ ! -f "server/.env" ]; then
        echo -e "${YELLOW}⚠ .env file not found, please create it from .env.example${NC}"
        echo "The demo will use mock API responses for external services"
    else
        echo -e "${GREEN}✓ Environment file found${NC}"
    fi
    
    # Start services
    echo ""
    start_services
    
    # Final instructions
    echo ""
    echo "🎉 Demo setup completed successfully!"
    echo ""
    echo "📋 What's included in the demo:"
    echo "   • 8 sample customers with realistic data"
    echo "   • 8 active conversations across all channels"
    echo "   • 20+ sample messages showing conversation flows"
    echo "   • 5 pre-configured automation journeys"
    echo "   • Mock API responses for Twilio and SendGrid"
    echo ""
    echo "🔧 Demo features:"
    echo "   • Multi-channel conversations (WhatsApp, Email, SMS, Web Chat)"
    echo "   • Real-time messaging with WebSocket"
    echo "   • Customer management and search"
    echo "   • Journey automation workflows"
    echo "   • Professional dashboard interface"
    echo ""
    echo "🛑 To stop the demo:"
    echo "   ./stop-demo.sh"
    echo ""
    echo "📖 For more information, see README.md"
    echo ""
    echo -e "${GREEN}Happy exploring! 🚀${NC}"
}

# Cleanup function
cleanup() {
    echo ""
    echo "🧹 Cleaning up..."
    if [ -f "server.pid" ]; then
        kill $(cat server.pid) 2>/dev/null || true
        rm server.pid
    fi
    if [ -f "client.pid" ]; then
        kill $(cat client.pid) 2>/dev/null || true
        rm client.pid
    fi
}

# Set up trap for cleanup
trap cleanup EXIT

# Run main function
main "$@"
