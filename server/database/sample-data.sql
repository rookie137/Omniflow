-- Sample data for Omni-Flow demonstration
-- This file populates the database with realistic demo data

-- Insert sample customers
INSERT INTO customers (id, shopify_customer_id, name, email, phone_number, created_at) VALUES
(1, 12345, 'John Doe', 'john.doe@example.com', '+1234567890', NOW() - INTERVAL '30 days'),
(2, 23456, 'Jane Smith', 'jane.smith@example.com', '+1234567891', NOW() - INTERVAL '25 days'),
(3, 34567, 'Mike Johnson', 'mike.johnson@example.com', '+1234567892', NOW() - INTERVAL '20 days'),
(4, 45678, 'Sarah Wilson', 'sarah.wilson@example.com', '+1234567893', NOW() - INTERVAL '15 days'),
(5, NULL, 'Alex Brown', 'alex.brown@example.com', '+1234567894', NOW() - INTERVAL '10 days'),
(6, 56789, 'Emily Davis', 'emily.davis@example.com', '+1234567895', NOW() - INTERVAL '5 days'),
(7, 67890, 'David Miller', 'david.miller@example.com', '+1234567896', NOW() - INTERVAL '3 days'),
(8, NULL, 'Lisa Garcia', 'lisa.garcia@example.com', '+1234567897', NOW() - INTERVAL '1 day');

-- Insert sample conversations
INSERT INTO conversations (id, customer_id, channel, last_message_at, created_at) VALUES
(1, 1, 'whatsapp', NOW() - INTERVAL '2 hours', NOW() - INTERVAL '1 day'),
(2, 2, 'email', NOW() - INTERVAL '4 hours', NOW() - INTERVAL '2 days'),
(3, 3, 'sms', NOW() - INTERVAL '6 hours', NOW() - INTERVAL '3 days'),
(4, 4, 'webchat', NOW() - INTERVAL '1 hour', NOW() - INTERVAL '4 hours'),
(5, 5, 'whatsapp', NOW() - INTERVAL '30 minutes', NOW() - INTERVAL '2 hours'),
(6, 6, 'email', NOW() - INTERVAL '8 hours', NOW() - INTERVAL '1 day'),
(7, 7, 'whatsapp', NOW() - INTERVAL '3 hours', NOW() - INTERVAL '6 hours'),
(8, 8, 'webchat', NOW() - INTERVAL '15 minutes', NOW() - INTERVAL '30 minutes');

-- Insert sample messages
INSERT INTO messages (id, conversation_id, content, direction, status, timestamp, sender_type, channel) VALUES
-- Conversation 1 (WhatsApp with John Doe)
(1, 1, 'Hi! I need help with my recent order #12345', 'inbound', 'delivered', NOW() - INTERVAL '2 hours', 'customer', 'whatsapp'),
(2, 1, 'Hello John! I''d be happy to help you with your order. Let me check the status for you.', 'outbound', 'read', NOW() - INTERVAL '2 hours' + INTERVAL '5 minutes', 'agent', 'whatsapp'),
(3, 1, 'Your order #12345 is currently being processed and will ship within 24 hours. You''ll receive a tracking number via email.', 'outbound', 'read', NOW() - INTERVAL '2 hours' + INTERVAL '6 minutes', 'agent', 'whatsapp'),
(4, 1, 'Thank you so much! That''s exactly what I needed to know.', 'inbound', 'delivered', NOW() - INTERVAL '2 hours' + INTERVAL '10 minutes', 'customer', 'whatsapp'),

-- Conversation 2 (Email with Jane Smith)
(5, 2, 'I received a damaged product in my last order. Can you help me with a replacement?', 'inbound', 'delivered', NOW() - INTERVAL '4 hours', 'customer', 'email'),
(6, 2, 'I''m sorry to hear about the damaged product, Jane. We''ll send you a replacement right away. Could you please send us a photo of the damaged item?', 'outbound', 'delivered', NOW() - INTERVAL '4 hours' + INTERVAL '30 minutes', 'agent', 'email'),
(7, 2, 'I''ve attached photos of the damaged item. Thank you for the quick response!', 'inbound', 'delivered', NOW() - INTERVAL '3 hours', 'customer', 'email'),

-- Conversation 3 (SMS with Mike Johnson)
(8, 3, 'When will my order arrive? It''s been 5 days since I placed it.', 'inbound', 'delivered', NOW() - INTERVAL '6 hours', 'customer', 'sms'),
(9, 3, 'Hi Mike! Your order is out for delivery today. You should receive it by 6 PM. Tracking: TRK123456789', 'outbound', 'delivered', NOW() - INTERVAL '6 hours' + INTERVAL '15 minutes', 'agent', 'sms'),

-- Conversation 4 (Web Chat with Sarah Wilson)
(10, 4, 'I''m interested in your premium subscription. What are the benefits?', 'inbound', 'delivered', NOW() - INTERVAL '1 hour', 'customer', 'webchat'),
(11, 4, 'Great question! Our premium subscription includes free shipping, priority support, early access to sales, and exclusive member discounts. Would you like me to send you more details?', 'outbound', 'read', NOW() - INTERVAL '1 hour' + INTERVAL '2 minutes', 'agent', 'webchat'),
(12, 4, 'Yes, please send me the details. I''m particularly interested in the shipping benefits.', 'inbound', 'delivered', NOW() - INTERVAL '1 hour' + INTERVAL '5 minutes', 'customer', 'webchat'),

-- Conversation 5 (WhatsApp with Alex Brown)
(13, 5, 'Hello! I''m looking for a birthday gift for my sister. She loves skincare products.', 'inbound', 'delivered', NOW() - INTERVAL '30 minutes', 'customer', 'whatsapp'),
(14, 5, 'Hi Alex! I''d love to help you find the perfect gift. What''s your budget range, and does she have any specific skin concerns?', 'outbound', 'delivered', NOW() - INTERVAL '25 minutes', 'agent', 'whatsapp'),

-- Conversation 6 (Email with Emily Davis)
(15, 6, 'I want to return an item I purchased last week. What''s your return policy?', 'inbound', 'delivered', NOW() - INTERVAL '8 hours', 'customer', 'email'),
(16, 6, 'Hi Emily! We have a 30-day return policy for unused items in original packaging. I''ll send you a prepaid return label. What item would you like to return?', 'outbound', 'delivered', NOW() - INTERVAL '7 hours', 'agent', 'email'),

-- Conversation 7 (WhatsApp with David Miller)
(17, 7, 'Is there a discount code I can use for my first purchase?', 'inbound', 'delivered', NOW() - INTERVAL '3 hours', 'customer', 'whatsapp'),
(18, 7, 'Welcome to our store, David! Use code WELCOME10 for 10% off your first order. Valid for the next 7 days!', 'outbound', 'read', NOW() - INTERVAL '3 hours' + INTERVAL '5 minutes', 'agent', 'whatsapp'),

-- Conversation 8 (Web Chat with Lisa Garcia)
(19, 8, 'Hi, I''m having trouble with the checkout process. The payment isn''t going through.', 'inbound', 'delivered', NOW() - INTERVAL '15 minutes', 'customer', 'webchat'),
(20, 8, 'I''m sorry you''re experiencing issues with checkout, Lisa. Let me help you troubleshoot this. What payment method are you trying to use?', 'outbound', 'delivered', NOW() - INTERVAL '10 minutes', 'agent', 'webchat');

-- Insert sample journeys
INSERT INTO journeys (id, name, trigger_event, is_active, created_at, updated_at) VALUES
(1, 'Welcome New Customer', 'customer_created', true, NOW() - INTERVAL '7 days', NOW()),
(2, 'Abandoned Cart Recovery', 'abandoned_cart', true, NOW() - INTERVAL '5 days', NOW()),
(3, 'Order Confirmation', 'order_placed', true, NOW() - INTERVAL '3 days', NOW()),
(4, 'Post-Purchase Follow-up', 'order_delivered', false, NOW() - INTERVAL '2 days', NOW()),
(5, 'Win-Back Campaign', 'customer_inactive', true, NOW() - INTERVAL '1 day', NOW());

-- Insert sample journey steps
INSERT INTO journey_steps (id, journey_id, step_order, channel, message_template, delay_seconds) VALUES
-- Welcome New Customer Journey
(1, 1, 1, 'email', 'Welcome to Omni-Flow, {name}! We''re excited to have you as a customer. Here''s a 10% discount code for your first purchase: WELCOME10', 0),
(2, 1, 2, 'whatsapp', 'Hi {name}! 👋 Thanks for joining us. Don''t forget to use your welcome discount: WELCOME10', 86400),

-- Abandoned Cart Recovery Journey
(3, 2, 1, 'whatsapp', 'Hi {name}! You left something great in your cart 🛒 Complete your order now: {cart_url}', 3600),
(4, 2, 2, 'email', 'Don''t miss out, {name}! Your cart is waiting. Get 10% off with code SAVE10: {cart_url}', 86400),
(5, 2, 3, 'sms', 'Last chance, {name}! Your cart expires soon. Complete your order: {cart_url}', 172800),

-- Order Confirmation Journey
(6, 3, 1, 'email', 'Order confirmed! Thanks for your purchase, {name}. Order #{order_number} will be processed within 24 hours.', 0),
(7, 3, 2, 'whatsapp', 'Great news, {name}! Your order #{order_number} has shipped. Track it here: {tracking_url}', 86400),

-- Post-Purchase Follow-up Journey
(8, 4, 1, 'email', 'How was your experience, {name}? We''d love your feedback on order #{order_number}', 604800),
(9, 4, 2, 'whatsapp', 'Thanks for being a valued customer, {name}! Here''s 15% off your next order: LOYAL15', 1209600),

-- Win-Back Campaign Journey
(10, 5, 1, 'email', 'We miss you, {name}! Come back and enjoy 20% off your next purchase: COMEBACK20', 0),
(11, 5, 2, 'whatsapp', 'Special offer just for you, {name}! 25% off everything. Use code: RETURN25', 259200);

-- Insert sample journey executions
INSERT INTO journey_executions (id, journey_id, customer_id, status, current_step, started_at, completed_at) VALUES
(1, 1, 6, 'completed', 2, NOW() - INTERVAL '5 days', NOW() - INTERVAL '4 days'),
(2, 1, 7, 'completed', 2, NOW() - INTERVAL '3 days', NOW() - INTERVAL '2 days'),
(3, 1, 8, 'in_progress', 1, NOW() - INTERVAL '1 day', NULL),
(4, 2, 1, 'completed', 3, NOW() - INTERVAL '10 days', NOW() - INTERVAL '8 days'),
(5, 2, 3, 'in_progress', 2, NOW() - INTERVAL '2 days', NULL),
(6, 3, 2, 'completed', 2, NOW() - INTERVAL '6 days', NOW() - INTERVAL '5 days'),
(7, 3, 4, 'completed', 2, NOW() - INTERVAL '4 hours', NOW() - INTERVAL '3 hours'),
(8, 5, 5, 'in_progress', 1, NOW() - INTERVAL '12 hours', NULL);

-- Reset sequences to proper values
SELECT setval('customers_id_seq', (SELECT MAX(id) FROM customers));
SELECT setval('conversations_id_seq', (SELECT MAX(id) FROM conversations));
SELECT setval('messages_id_seq', (SELECT MAX(id) FROM messages));
SELECT setval('journeys_id_seq', (SELECT MAX(id) FROM journeys));
SELECT setval('journey_steps_id_seq', (SELECT MAX(id) FROM journey_steps));
SELECT setval('journey_executions_id_seq', (SELECT MAX(id) FROM journey_executions));
