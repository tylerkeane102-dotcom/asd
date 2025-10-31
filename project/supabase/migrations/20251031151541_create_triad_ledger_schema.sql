/*
  # Triad Ledger Database Schema - Complete Setup

  ## Overview
  This migration creates the complete database structure for Triad Ledger, a client-centric 
  bookkeeping SaaS application. All tables are scoped to support multi-tenant architecture 
  where bookkeepers manage multiple clients.

  ## 1. New Tables

  ### users
  - `id` (uuid, primary key) - User identifier linked to auth.users
  - `email` (text, unique) - User email address
  - `phone` (text, nullable) - User phone number
  - `full_name` (text) - User's full name
  - `created_at` (timestamptz) - Account creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### clients
  - `id` (uuid, primary key) - Client identifier
  - `user_id` (uuid, foreign key) - Owner bookkeeper reference
  - `name` (text) - Client business name
  - `business_type` (text) - Type of business (Retail, Service, etc.)
  - `description` (text, nullable) - Client description
  - `balance` (numeric) - Current calculated balance
  - `bank_token` (text, nullable) - Mock Plaid token for bank connection
  - `last_synced_at` (timestamptz, nullable) - Last bank sync timestamp
  - `created_at` (timestamptz) - Client creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### transactions
  - `id` (uuid, primary key) - Transaction identifier
  - `client_id` (uuid, foreign key) - Associated client
  - `date` (date) - Transaction date
  - `amount` (numeric) - Transaction amount (positive for income, negative for expenses)
  - `description` (text) - Transaction description
  - `category` (text) - Transaction category (Income, Expense, Travel, etc.)
  - `tags` (jsonb) - Array of tags for filtering
  - `status` (text) - Transaction status (Pending, Reconciled)
  - `receipt_id` (uuid, nullable, foreign key) - Optional linked receipt
  - `created_at` (timestamptz) - Transaction creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### receipts
  - `id` (uuid, primary key) - Receipt identifier
  - `client_id` (uuid, foreign key) - Associated client
  - `transaction_id` (uuid, nullable, foreign key) - Optional linked transaction
  - `file_path` (text) - Storage path for receipt file
  - `file_name` (text) - Original file name
  - `ocr_text` (text, nullable) - Extracted text from OCR (mock)
  - `vendor` (text, nullable) - Extracted vendor name
  - `amount` (numeric, nullable) - Extracted amount
  - `created_at` (timestamptz) - Receipt upload timestamp

  ## 2. Security
  - Enable RLS on all tables
  - Users can only access their own data
  - All operations scoped by user_id or through client ownership
  - Authenticated access required for all operations

  ## 3. Indexes
  - Performance indexes on foreign keys and frequently queried columns
  - Composite indexes for common query patterns (client_id + date, etc.)

  ## 4. Important Notes
  - All monetary amounts stored as numeric(12,2) for precision
  - Timestamps use timestamptz for timezone awareness
  - JSONB used for flexible tag arrays
  - Cascading deletes configured for data integrity
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  phone text,
  full_name text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create clients table
CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  business_type text NOT NULL DEFAULT 'Other',
  description text,
  balance numeric(12,2) DEFAULT 0,
  bank_token text,
  last_synced_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create receipts table (before transactions due to FK)
CREATE TABLE IF NOT EXISTS receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  transaction_id uuid,
  file_path text NOT NULL,
  file_name text NOT NULL,
  ocr_text text,
  vendor text,
  amount numeric(12,2),
  created_at timestamptz DEFAULT now()
);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  amount numeric(12,2) NOT NULL,
  description text NOT NULL,
  category text NOT NULL DEFAULT 'Uncategorized',
  tags jsonb DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'Pending',
  receipt_id uuid REFERENCES receipts(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add FK from receipts to transactions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'receipts_transaction_id_fkey'
  ) THEN
    ALTER TABLE receipts 
    ADD CONSTRAINT receipts_transaction_id_fkey 
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_client_id ON transactions(client_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);
CREATE INDEX IF NOT EXISTS idx_transactions_client_date ON transactions(client_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_receipts_client_id ON receipts(client_id);
CREATE INDEX IF NOT EXISTS idx_receipts_transaction_id ON receipts(transaction_id);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for clients table
CREATE POLICY "Users can view own clients"
  ON clients FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own clients"
  ON clients FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own clients"
  ON clients FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own clients"
  ON clients FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies for transactions table
CREATE POLICY "Users can view transactions for own clients"
  ON transactions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = transactions.client_id
      AND clients.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert transactions for own clients"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = transactions.client_id
      AND clients.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update transactions for own clients"
  ON transactions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = transactions.client_id
      AND clients.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = transactions.client_id
      AND clients.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete transactions for own clients"
  ON transactions FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = transactions.client_id
      AND clients.user_id = auth.uid()
    )
  );

-- RLS Policies for receipts table
CREATE POLICY "Users can view receipts for own clients"
  ON receipts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = receipts.client_id
      AND clients.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert receipts for own clients"
  ON receipts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = receipts.client_id
      AND clients.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update receipts for own clients"
  ON receipts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = receipts.client_id
      AND clients.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = receipts.client_id
      AND clients.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete receipts for own clients"
  ON receipts FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM clients
      WHERE clients.id = receipts.client_id
      AND clients.user_id = auth.uid()
    )
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_clients_updated_at ON clients;
CREATE TRIGGER update_clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_transactions_updated_at ON transactions;
CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();