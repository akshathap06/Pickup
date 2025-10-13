import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Database types
export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: 'rider' | 'driver' | 'both';
  created_at: string;
}

export interface Vehicle {
  id: string;
  driver_id: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plate: string;
  created_at: string;
}

export interface DriverDoc {
  id: string;
  driver_id: string;
  type: string;
  file_path: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface Ride {
  id: string;
  rider_id: string;
  driver_id: string | null;
  origin: {
    lat: number;
    lng: number;
    address: string;
  };
  destination: {
    lat: number;
    lng: number;
    address: string;
  };
  distance_km: number | null;
  duration_min: number | null;
  est_price_cents: number | null;
  final_price_cents: number | null;
  status: 'requested' | 'accepted' | 'en_route' | 'arrived' | 'in_progress' | 'completed' | 'canceled';
  created_at: string;
  updated_at: string;
}

export interface Rating {
  id: string;
  ride_id: string;
  rater_id: string;
  ratee_id: string;
  stars: number;
  comment: string | null;
  created_at: string;
}

export interface DriverSubscription {
  driver_id: string;
  status: 'active' | 'past_due' | 'canceled' | 'expired';
  renews_at: string | null;
  product_id: string | null;
  updated_at: string;
}
