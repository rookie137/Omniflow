# Omni-Flow Setup Without Docker

This guide helps you set up Omni-Flow without Docker by running PostgreSQL and Node.js directly on your system.

## Prerequisites

- **Node.js** v20 or higher
- **PostgreSQL** 15 or higher
- **npm** (comes with Node.js)

## Step 1: Install PostgreSQL

### macOS (using Homebrew)
```bash
# Install PostgreSQL
brew install postgresql@15

# Start PostgreSQL service
brew services start postgresql@15

# Create database
createdb omniflow
```

### Ubuntu/Debian
```bash
# Install PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# Start PostgreSQL service
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database
sudo -u postgres createdb omniflow
```

### Windows
1. Download PostgreSQL from https://www.postgresql.org/download/windows/
2. Install and follow the setup wizard
3. Use pgAdmin or command line to create database `omniflow`

## Step 2: Configure Environment

```bash
# Copy environment template
cp server/.env.example server/.env

# Edit the .env file with your settings
nano server/.env
```

Update the `DATABASE_URL` in your `.env` file:
```env
DATABASE_URL=postgresql://username:password@localhost:5432/omniflow
```

Replace `username` and `password` with your PostgreSQL credentials.

## Step 3: Set Up Database Schema

```bash
# Navigate to server directory
cd server

# Run database schema
psql omniflow < database/schema.sql
```

If you get permission errors, try:
```bash
# For macOS/Linux
sudo -u postgres psql omniflow < database/schema.sql

# Or connect to psql and run manually
psql omniflow
\i database/schema.sql
\q
```

## Step 4: Install Dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

## Step 5: Start the Application

### Terminal 1: Start the Server
```bash
cd server
npm run dev
```

The server will start on http://localhost:3001

### Terminal 2: Start the Client
```bash
cd client
npm start
```

The client will start on http://localhost:3000

## Step 6: Verify Setup

Run the test script:
```bash
# Make sure server is running, then:
./test-setup.sh
```

Or manually test the health endpoint:
```bash
curl http://localhost:3001/health
```

## Troubleshooting

### Database Connection Issues

1. **Check PostgreSQL is running**:
   ```bash
   # macOS
   brew services list | grep postgresql
   
   # Linux
   sudo systemctl status postgresql
   ```

2. **Test database connection**:
   ```bash
   psql omniflow -c "SELECT version();"
   ```

3. **Check database exists**:
   ```bash
   psql -l | grep omniflow
   ```

### Port Conflicts

If ports 3000 or 3001 are in use:

1. **Change server port** in `server/.env`:
   ```env
   SERVER_PORT=3002
   ```

2. **Change client port** by setting environment variable:
   ```bash
   PORT=3001 npm start
   ```

### Permission Issues

If you get permission errors with PostgreSQL:

1. **Create a PostgreSQL user**:
   ```bash
   sudo -u postgres createuser --interactive
   ```

2. **Grant permissions**:
   ```bash
   sudo -u postgres psql
   GRANT ALL PRIVILEGES ON DATABASE omniflow TO your_username;
   \q
   ```

## Next Steps

1. **Configure API Keys**: Add your Twilio, SendGrid, and Shopify credentials to `.env`
2. **Test Webhooks**: Use ngrok or similar tool to expose your local server for webhook testing
3. **Explore the API**: Check out `API_TESTING.md` for comprehensive testing examples

## Production Deployment

For production deployment without Docker:

1. **Use PM2** for process management:
   ```bash
   npm install -g pm2
   pm2 start server/server.js --name omni-flow-server
   ```

2. **Set up Nginx** as reverse proxy
3. **Use PostgreSQL** with proper backup and monitoring
4. **Set up SSL certificates** for HTTPS

## Support

If you encounter issues:
1. Check the logs in `server/logs/`
2. Verify all environment variables are set correctly
3. Ensure PostgreSQL is running and accessible
4. Check firewall settings for the required ports
