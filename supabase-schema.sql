-- Supabase Database Schema for TinyDabba NFC Card App
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Orders table (must be created first since cards references it)
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_address TEXT NOT NULL,
  customer_city TEXT NOT NULL,
  customer_state TEXT NOT NULL,
  customer_pincode TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  total_amount INTEGER NOT NULL,          -- Amount in paise (INR)
  utr_number TEXT,                        -- UPI Transaction Reference
  payment_status TEXT DEFAULT 'pending_approval' CHECK (payment_status IN ('pending_approval', 'approved', 'rejected')),
  assigned_card_ids TEXT[],               -- Array of card_ids assigned to this order
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cards table
CREATE TABLE IF NOT EXISTS cards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  card_id TEXT UNIQUE NOT NULL,           -- e.g., TD84K2, QB4098
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  owner_email TEXT,                       -- Email of the owner (for pre-assignment)
  is_activated BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'available' CHECK (status IN ('available', 'assigned', 'activated')),
  link_type TEXT CHECK (link_type IN ('Google Review', 'WhatsApp', 'UPI', 'Instagram', 'Custom')),
  target_url TEXT,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_cards_card_id ON cards(card_id);
CREATE INDEX IF NOT EXISTS idx_cards_user_id ON cards(user_id);
CREATE INDEX IF NOT EXISTS idx_cards_owner_email ON cards(owner_email);
CREATE INDEX IF NOT EXISTS idx_cards_status ON cards(status);
CREATE INDEX IF NOT EXISTS idx_cards_order_id ON cards(order_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_customer_phone ON orders(customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_utr_number ON orders(utr_number);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);

-- Row Level Security (RLS) Policies
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to allow re-running)
DROP POLICY IF EXISTS "Users can view their own cards" ON cards;
DROP POLICY IF EXISTS "Users can update their own cards" ON cards;
DROP POLICY IF EXISTS "Users can view their own orders" ON orders;
DROP POLICY IF EXISTS "Anyone can create orders" ON orders;

-- Cards policies
-- Users can read their own cards (by user_id or owner_email)
CREATE POLICY "Users can view their own cards" ON cards
  FOR SELECT USING (
    auth.uid() = user_id OR 
    auth.email() = owner_email
  );

-- Users can update their own cards (activate, edit link)
CREATE POLICY "Users can update their own cards" ON cards
  FOR UPDATE USING (
    auth.uid() = user_id OR 
    auth.email() = owner_email
  );

-- Admin can do everything (using service role key)
-- Service role bypasses RLS automatically

-- Orders policies
-- Users can view their own orders
CREATE POLICY "Users can view their own orders" ON orders
  FOR SELECT USING (
    auth.email() = customer_email
  );

-- Anyone can insert orders (for checkout)
CREATE POLICY "Anyone can create orders" ON orders
  FOR INSERT WITH CHECK (true);

-- Admin functions (using service role)
-- Service role bypasses RLS automatically

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_cards_updated_at ON cards;
DROP TRIGGER IF EXISTS update_orders_updated_at ON orders;

-- Triggers for updated_at
CREATE TRIGGER update_cards_updated_at BEFORE UPDATE ON cards
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Helper function to generate unique card IDs
CREATE OR REPLACE FUNCTION generate_unique_card_id(prefix TEXT DEFAULT 'TD')
RETURNS TEXT AS $$
DECLARE
  new_id TEXT;
  chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  attempts INTEGER := 0;
BEGIN
  LOOP
    new_id := prefix;
    FOR i IN 1..6 LOOP
      new_id := new_id || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    
    IF NOT EXISTS (SELECT 1 FROM cards WHERE card_id = new_id) THEN
      RETURN new_id;
    END IF;
    
    attempts := attempts + 1;
    IF attempts > 100 THEN
      RAISE EXCEPTION 'Failed to generate unique card ID after 100 attempts';
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to auto-assign cards to order on approval (fixed version)
CREATE OR REPLACE FUNCTION assign_cards_to_order(p_order_id UUID)
RETURNS VOID AS $$
DECLARE
  v_order RECORD;
  v_card RECORD;
  v_needed INTEGER;
  v_new_card_ids TEXT[];
  i INTEGER;
  v_card_id TEXT;
  v_assigned_ids UUID[];
BEGIN
  -- Get order details
  SELECT * INTO v_order FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  
  -- Get available card IDs (not full records)
  SELECT ARRAY_AGG(id) INTO v_assigned_ids
  FROM cards 
  WHERE status = 'available' 
  LIMIT v_order.quantity;
  
  v_needed := v_order.quantity - COALESCE(array_length(v_assigned_ids, 1), 0);
  
  -- Generate new cards if needed
  IF v_needed > 0 THEN
    v_new_card_ids := ARRAY[]::TEXT[];
    FOR i IN 1..v_needed LOOP
      v_card_id := generate_unique_card_id('TD');
      v_new_card_ids := v_new_card_ids || v_card_id;
    END LOOP;
    
    INSERT INTO cards (card_id, status, owner_email, order_id)
    SELECT unnest(v_new_card_ids), 'available', v_order.customer_email, p_order_id
    RETURNING id INTO v_assigned_ids;
  END IF;
  
  -- Assign cards to order
  UPDATE cards 
  SET status = 'assigned', 
      owner_email = v_order.customer_email,
      order_id = p_order_id
  WHERE id = ANY(v_assigned_ids);
  
  -- Update order with assigned card IDs
  UPDATE orders 
  SET payment_status = 'approved',
      assigned_card_ids = (SELECT array_agg(card_id) FROM cards WHERE order_id = p_order_id)
  WHERE id = p_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;