import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Car = {
  id: string;
  make: string;
  model: string;
  year: number;
  license_plate: string;
  vin: string;
  registration_date: string;
  registration_expiry: string;
  insurance_expiry: string | null;
  inspection_due: string | null;
  assigned_to: string;
  insurance_notification_email: string;
  status: 'active' | 'expired' | 'pending_renewal' | 'decommissioned';
  notes: string;
  created_at: string;
  updated_at: string;
  created_by: string | null;
};

export type NotificationSetting = {
  id: string;
  notification_type: 'registration' | 'insurance' | 'inspection';
  days_before: number;
  enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type CarAlert = {
  car: Car;
  type: 'registration' | 'insurance' | 'inspection';
  daysUntilExpiry: number;
  expiryDate: string;
};
