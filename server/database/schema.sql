-- Omni-Flow Database Schema
-- PostgreSQL 15+ compatible

-- Create database (run this separately if needed)
-- CREATE DATABASE omniflow;

-- Enable UUID extension for better ID generation (optional)
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Customers table
CREATE TABLE customers (
    id SERIAL PRIMARY KEY,
    shopify_customer_id BIGINT UNIQUE,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    phone_number TEXT UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for frequently queried columns
CREATE INDEX idx_customers_shopify_id ON customers(shopify_customer_id);
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_phone ON customers(phone_number);

-- Conversations table
CREATE TABLE conversations (
    id SERIAL PRIMARY KEY,
    customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    channel TEXT NOT NULL,
    last_message_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for conversations
CREATE INDEX idx_conversations_customer_id ON conversations(customer_id);
CREATE INDEX idx_conversations_channel ON conversations(channel);
CREATE INDEX idx_conversations_last_message ON conversations(last_message_at);

-- Messages table
CREATE TABLE messages (
    id SERIAL PRIMARY KEY,
    conversation_id INT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
    status TEXT DEFAULT 'delivered' CHECK (status IN ('pending', 'delivered', 'failed', 'read')),
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    sender_type TEXT DEFAULT 'customer' CHECK (sender_type IN ('customer', 'agent', 'system'))
);

-- Create indexes for messages
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_timestamp ON messages(timestamp);
CREATE INDEX idx_messages_direction ON messages(direction);

-- Journeys table
CREATE TABLE journeys (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    trigger_event TEXT NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for journeys
CREATE INDEX idx_journeys_trigger_event ON journeys(trigger_event);
CREATE INDEX idx_journeys_active ON journeys(is_active);

-- Journey steps table
CREATE TABLE journey_steps (
    id SERIAL PRIMARY KEY,
    journey_id INT NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
    step_order INT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email', 'sms', 'web_chat')),
    message_template TEXT NOT NULL,
    delay_seconds INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for journey steps
CREATE INDEX idx_journey_steps_journey_id ON journey_steps(journey_id);
CREATE INDEX idx_journey_steps_order ON journey_steps(journey_id, step_order);

-- Journey executions table (to track which journeys have been triggered for which customers)
CREATE TABLE journey_executions (
    id SERIAL PRIMARY KEY,
    journey_id INT NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
    customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'cancelled')),
    current_step INT DEFAULT 1,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    UNIQUE(journey_id, customer_id, started_at)
);

-- Create indexes for journey executions
CREATE INDEX idx_journey_executions_journey_customer ON journey_executions(journey_id, customer_id);
CREATE INDEX idx_journey_executions_status ON journey_executions(status);

-- Insert sample data for testing
INSERT INTO journeys (name, trigger_event, is_active) VALUES 
('Abandoned Cart Recovery', 'abandoned_cart', TRUE),
('Welcome Series', 'customer_created', TRUE),
('Order Confirmation', 'order_placed', TRUE);

INSERT INTO journey_steps (journey_id, step_order, channel, message_template, delay_seconds) VALUES 
-- Abandoned Cart Recovery Journey
(1, 1, 'whatsapp', 'Hi {name}! We noticed you left something great in your cart. Complete your order here: {cart_url}', 3600),
(1, 2, 'email', 'Don''t miss out! Your cart is waiting with a special 10% discount. Use code: SAVE10', 86400),

-- Welcome Series Journey  
(2, 1, 'email', 'Welcome to our store, {name}! Here''s a 15% discount for your first order: WELCOME15', 0),
(2, 2, 'whatsapp', 'Hi {name}! How are you enjoying our products? Let us know if you need any help!', 604800),

-- Order Confirmation Journey
(3, 1, 'email', 'Thank you for your order, {name}! Your order #{order_number} has been confirmed.', 0),
(3, 2, 'whatsapp', 'Your order #{order_number} has been shipped! Track it here: {tracking_url}', 172800);
