#!/bin/bash

# Omni-Flow Setup Test Script
# This script tests the basic functionality of the Omni-Flow platform

set -e

echo "🚀 Starting Omni-Flow Setup Test..."

# Configuration
BASE_URL="http://localhost:3001"
API_URL="$BASE_URL/api"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

# Function to run test
run_test() {
    local test_name="$1"
    local test_command="$2"
    local expected_status="$3"
    
    echo -n "Testing $test_name... "
    
    if response=$(eval "$test_command" 2>/dev/null); then
        status_code=$(echo "$response" | tail -n1)
        if [[ "$status_code" == "$expected_status" ]]; then
            echo -e "${GREEN}✓ PASSED${NC}"
            ((TESTS_PASSED++))
        else
            echo -e "${RED}✗ FAILED${NC} (Expected: $expected_status, Got: $status_code)"
            ((TESTS_FAILED++))
        fi
    else
        echo -e "${RED}✗ FAILED${NC} (Connection error)"
        ((TESTS_FAILED++))
    fi
}

# Function to check if server is running
check_server() {
    echo "🔍 Checking if server is running..."
    
    if curl -s "$BASE_URL/health" > /dev/null; then
        echo -e "${GREEN}✓ Server is running${NC}"
        return 0
    else
        echo -e "${RED}✗ Server is not running${NC}"
        echo "Please start the server with: npm start (in server directory)"
        exit 1
    fi
}

# Function to check database connection
check_database() {
    echo "🗄️  Checking database connection..."
    
    response=$(curl -s -w "%{http_code}" "$BASE_URL/health")
    status_code=$(echo "$response" | tail -c 4)
    
    if [[ "$status_code" == "200" ]]; then
        echo -e "${GREEN}✓ Database connection successful${NC}"
    else
        echo -e "${RED}✗ Database connection failed${NC}"
        echo "Please check your DATABASE_URL configuration"
        exit 1
    fi
}

# Main test execution
main() {
    echo "================================================"
    echo "🧪 Omni-Flow Platform Test Suite"
    echo "================================================"
    
    # Pre-flight checks
    check_server
    check_database
    
    echo ""
    echo "📋 Running API Tests..."
    echo "------------------------"
    
    # Health check
    run_test "Health Check" \
        "curl -s -w '%{http_code}' '$BASE_URL/health'" \
        "200"
    
    # Customer API tests
    run_test "List Customers" \
        "curl -s -w '%{http_code}' '$API_URL/customers'" \
        "200"
    
    run_test "Create Customer" \
        "curl -s -w '%{http_code}' -X POST '$API_URL/customers' -H 'Content-Type: application/json' -d '{\"name\":\"Test User\",\"email\":\"test@example.com\"}'" \
        "201"
    
    # Conversation API tests
    run_test "List Conversations" \
        "curl -s -w '%{http_code}' '$API_URL/conversations'" \
        "200"
    
    # Journey API tests
    run_test "List Journeys" \
        "curl -s -w '%{http_code}' '$API_URL/journeys'" \
        "200"
    
    run_test "Create Journey" \
        "curl -s -w '%{http_code}' -X POST '$API_URL/journeys' -H 'Content-Type: application/json' -d '{\"name\":\"Test Journey\",\"trigger_event\":\"test_event\",\"steps\":[{\"step_order\":1,\"channel\":\"email\",\"message_template\":\"Test message\",\"delay_seconds\":0}]}'" \
        "201"
    
    # Message API tests
    run_test "List Messages" \
        "curl -s -w '%{http_code}' '$API_URL/messages'" \
        "200"
    
    # Webhook tests (without HMAC for basic connectivity)
    run_test "Webhook Endpoint Accessibility" \
        "curl -s -w '%{http_code}' -X POST '$API_URL/webhooks/shopify' -H 'Content-Type: application/json' -d '{}'" \
        "401"  # Expected to fail HMAC verification
    
    echo ""
    echo "📊 Test Results"
    echo "==============="
    echo -e "Tests Passed: ${GREEN}$TESTS_PASSED${NC}"
    echo -e "Tests Failed: ${RED}$TESTS_FAILED${NC}"
    echo -e "Total Tests: $((TESTS_PASSED + TESTS_FAILED))"
    
    if [[ $TESTS_FAILED -eq 0 ]]; then
        echo ""
        echo -e "${GREEN}🎉 All tests passed! Omni-Flow is ready to use.${NC}"
        echo ""
        echo "Next steps:"
        echo "1. Configure your .env file with API keys"
        echo "2. Start the React client: cd client && npm start"
        echo "3. Visit http://localhost:3000 to access the dashboard"
        exit 0
    else
        echo ""
        echo -e "${RED}❌ Some tests failed. Please check the configuration.${NC}"
        exit 1
    fi
}

# Cleanup function
cleanup() {
    echo ""
    echo "🧹 Cleaning up test data..."
    
    # Remove test customer (if created)
    curl -s -X DELETE "$API_URL/customers/1" > /dev/null 2>&1 || true
    
    echo "✓ Cleanup completed"
}

# Set up trap for cleanup
trap cleanup EXIT

# Run main function
main "$@"
