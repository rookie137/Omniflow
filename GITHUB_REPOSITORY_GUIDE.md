# Omni-Flow GitHub Repository Guide

This document provides detailed instructions on which files should be included in the GitHub repository and how to set up and run the Omni-Flow project.

## Files to Include in GitHub Repository

The following files and directories should be pushed to the GitHub repository:

### Core Project Files
- `README.md` - Main project documentation
- `docker-compose.yml` - Docker configuration for running the application
- `API_TESTING.md` - API testing documentation
- `DEMO_GUIDE.md` - Guide for demonstrating the application
- `SETUP_WITHOUT_DOCKER.md` - Instructions for setting up without Docker
- `setup-demo.sh` - Script for setting up the demo
- `stop-demo.sh` - Script for stopping the demo
- `test-setup.sh` - Script for testing the setup
- `.gitignore` - Git ignore file (will create if not exists)

### Server Files
- `server/` - The entire server directory, including:
  - `server/server.js` - Main server entry point
  - `server/package.json` - Server dependencies
  - `server/package-lock.json` - Locked server dependencies
  - `server/.env.example` - Example environment variables (DO NOT include the actual .env file)
  - `server/Dockerfile` - Docker configuration for the server
  - `server/healthcheck.js` - Server health check script
  - `server/config/` - Configuration files
  - `server/database/` - Database schema and migrations
  - `server/routes/` - API routes
  - `server/services/` - Business logic services

### Client Files
- `client/` - The entire client directory, including:
  - `client/package.json` - Client dependencies
  - `client/package-lock.json` - Locked client dependencies
  - `client/public/` - Public assets
  - `client/src/` - Source code
  - `client/tailwind.config.js` - Tailwind CSS configuration
  - `client/postcss.config.js` - PostCSS configuration

### Documentation Files
- `PROJECT_SUMMARY.md` - Project summary
- `Omniflow.md` - Detailed project description

## Files to Exclude from GitHub Repository

The following files and directories should NOT be pushed to the GitHub repository:

- `server/.env` - Contains sensitive environment variables and API keys
- `server/node_modules/` - Server dependencies (will be installed via npm)
- `client/node_modules/` - Client dependencies (will be installed via npm)
- `logs/` - Log files
- `.DS_Store` - macOS system files
- Any temporary or generated files

## Step-by-Step Guide to Start the Project

### Prerequisites
1. Node.js v20 or higher
2. PostgreSQL 15 or higher (or Docker for containerized setup)
3. Git

### Step 1: Clone the Repository
```bash
git clone https://github.com/rookie137/Omniflow.git
cd Omniflow
```

### Step 2: Set Up Environment Variables
1. Create server environment file:
```bash
cp server/.env.example server/.env
```

2. Edit `server/.env` with your configuration:
```
DATABASE_URL=postgresql://omniflow_user:omniflow_password@postgres:5432/omniflow
SHOPIFY_API_SECRET=your_shopify_webhook_secret
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_whatsapp_number
SENDGRID_API_KEY=your_sendgrid_key
SENDGRID_VERIFIED_EMAIL=your_sendgrid_from_email
SERVER_PORT=3001
```

### Step 3: Start the Application

#### Option A: Using Docker (Recommended)
1. Make sure Docker and Docker Compose are installed
2. Run the following command:
```bash
docker-compose up --build
```
3. The application will be available at:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - Health Check: http://localhost:3001/health

#### Option B: Manual Setup
1. Install server dependencies:
```bash
cd server
npm install
```

2. Install client dependencies:
```bash
cd ../client
npm install
```

3. Set up the database:
```bash
# Create database (if using local PostgreSQL)
createdb omniflow

# Run schema
psql omniflow < server/database/schema.sql
```

4. Start the server:
```bash
cd ../server
npm run dev
```

5. In a new terminal, start the client:
```bash
cd ../client
npm start
```

6. The application will be available at:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001

### Step 4: Testing the Application

#### API Testing
Use the provided curl commands in `API_TESTING.md` to test the API endpoints.

Example:
```bash
# Health check
curl http://localhost:3001/health

# Create a journey
curl -X POST http://localhost:3001/api/journeys \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Welcome Series",
    "trigger_event": "customer_created",
    "is_active": true,
    "steps": [
      {
        "step_order": 1,
        "channel": "email",
        "message_template": "Welcome {name}! Thanks for joining us.",
        "delay_seconds": 0
      }
    ]
  }'
```

#### Demo Flow
Follow the instructions in `DEMO_GUIDE.md` to run through a complete demonstration of the application's features.

### Step 5: Development Workflow
1. Make changes to the code
2. Test your changes locally
3. Commit and push to GitHub:
```bash
git add .
git commit -m "Description of changes"
git push origin main
```

## Troubleshooting

### Common Issues

#### Database Connection Errors
```bash
# Check PostgreSQL is running
pg_isready -h localhost -p 5432

# Verify database exists
psql -l | grep omniflow
```

#### WebSocket Connection Issues
- Ensure server is running on correct port
- Check firewall settings for WebSocket connections
- Verify CORS configuration for cross-origin requests

#### External API Integration
- Verify API keys are correctly configured
- Check API rate limits and quotas
- Review webhook endpoint accessibility

## Additional Resources
- Check the main `README.md` for detailed documentation
- Refer to `API_TESTING.md` for API testing instructions
- See `DEMO_GUIDE.md` for demonstration instructions
