/*
  # Setup Insurance Notification Scheduler

  ## Overview
  Creates a table to track notification emails sent and sets up a mechanism to trigger daily insurance expiry checks.

  ## New Tables
  - `notification_logs` - Tracks sent email notifications to prevent duplicates
    - `id` (uuid, primary key)
    - `car_id` (uuid, foreign key to cars)
    - `user_id` (uuid, foreign key to auth.users)
    - `notification_type` (text) - 'insurance'
    - `sent_at` (timestamptz) - When email was sent
    - `created_at` (timestamptz)

  ## Notes
  1. Logs prevent duplicate emails being sent on the same day
  2. Edge Function `check-expiring-insurance` can be called daily via HTTP scheduler
  3. Configure external scheduler (e.g., GitHub Actions, EasyCron) to call the function endpoint daily
*/

CREATE TABLE IF NOT EXISTS notification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  car_id uuid NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  notification_type text NOT NULL DEFAULT 'insurance',
  sent_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  CONSTRAINT valid_notification_type CHECK (notification_type IN ('insurance', 'registration', 'inspection'))
);

ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their notification logs"
  ON notification_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_notification_logs_car_id ON notification_logs(car_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_user_id ON notification_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_sent_at ON notification_logs(sent_at);