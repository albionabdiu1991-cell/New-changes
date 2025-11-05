/*
  # Car Registration Management System

  ## Overview
  This migration creates a comprehensive system for managing company car registrations
  with notification capabilities for expiry dates and other important scenarios.

  ## New Tables
  
  ### `cars`
  Stores all registered vehicles with their details
  - `id` (uuid, primary key) - Unique identifier
  - `make` (text) - Car manufacturer
  - `model` (text) - Car model
  - `year` (integer) - Manufacturing year
  - `license_plate` (text, unique) - Vehicle registration plate
  - `vin` (text, unique) - Vehicle identification number
  - `registration_date` (date) - Initial registration date
  - `registration_expiry` (date) - When registration expires
  - `insurance_expiry` (date) - When insurance expires
  - `inspection_due` (date) - Next inspection due date
  - `assigned_to` (text) - Employee/department assigned to
  - `status` (text) - active, expired, pending_renewal, decommissioned
  - `notes` (text) - Additional information
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp
  - `created_by` (uuid) - User who created the record
  
  ### `notification_settings`
  Configurable notification thresholds
  - `id` (uuid, primary key) - Unique identifier
  - `notification_type` (text) - registration, insurance, inspection
  - `days_before` (integer) - Days before expiry to notify
  - `enabled` (boolean) - Whether notification is active
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ## Security
  - Enable Row Level Security (RLS) on all tables
  - Authenticated users can view all cars
  - Authenticated users can insert new car records
  - Authenticated users can update cars they created or all cars (flexible for team usage)
  - Authenticated users can delete cars
  - Authenticated users can manage notification settings

  ## Notes
  1. All dates are tracked separately for registration, insurance, and inspection
  2. Status field helps quickly identify cars needing attention
  3. Notification settings allow customizable warning periods
  4. VIN and license plate are unique to prevent duplicates
*/

-- Create cars table
CREATE TABLE IF NOT EXISTS cars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  make text NOT NULL,
  model text NOT NULL,
  year integer NOT NULL,
  license_plate text UNIQUE NOT NULL,
  vin text UNIQUE NOT NULL,
  registration_date date NOT NULL,
  registration_expiry date NOT NULL,
  insurance_expiry date,
  inspection_due date,
  assigned_to text DEFAULT '',
  status text DEFAULT 'active',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  CONSTRAINT valid_status CHECK (status IN ('active', 'expired', 'pending_renewal', 'decommissioned'))
);

-- Create notification_settings table
CREATE TABLE IF NOT EXISTS notification_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_type text NOT NULL,
  days_before integer NOT NULL DEFAULT 30,
  enabled boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_notification_type CHECK (notification_type IN ('registration', 'insurance', 'inspection'))
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_cars_status ON cars(status);
CREATE INDEX IF NOT EXISTS idx_cars_registration_expiry ON cars(registration_expiry);
CREATE INDEX IF NOT EXISTS idx_cars_insurance_expiry ON cars(insurance_expiry);
CREATE INDEX IF NOT EXISTS idx_cars_inspection_due ON cars(inspection_due);
CREATE INDEX IF NOT EXISTS idx_cars_created_by ON cars(created_by);

-- Enable Row Level Security
ALTER TABLE cars ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for cars table
CREATE POLICY "Authenticated users can view all cars"
  ON cars FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert cars"
  ON cars FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Authenticated users can update cars"
  ON cars FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete cars"
  ON cars FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for notification_settings table
CREATE POLICY "Authenticated users can view notification settings"
  ON notification_settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert notification settings"
  ON notification_settings FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update notification settings"
  ON notification_settings FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete notification settings"
  ON notification_settings FOR DELETE
  TO authenticated
  USING (true);

-- Insert default notification settings
INSERT INTO notification_settings (notification_type, days_before, enabled)
VALUES 
  ('registration', 30, true),
  ('insurance', 30, true),
  ('inspection', 14, true)
ON CONFLICT DO NOTHING;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_cars_updated_at ON cars;
CREATE TRIGGER update_cars_updated_at
  BEFORE UPDATE ON cars
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_notification_settings_updated_at ON notification_settings;
CREATE TRIGGER update_notification_settings_updated_at
  BEFORE UPDATE ON notification_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();