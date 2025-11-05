/*
  # Add Insurance Notification Email to Cars

  ## Changes
  - Added `insurance_notification_email` column to cars table for per-car email notifications
  - This allows different email addresses for each car (e.g., owner email, father's email, etc.)
  
  ## New Columns
  - `insurance_notification_email` (text) - Email address to send insurance expiry notifications to
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cars' AND column_name = 'insurance_notification_email'
  ) THEN
    ALTER TABLE cars ADD COLUMN insurance_notification_email text DEFAULT '';
  END IF;
END $$;
