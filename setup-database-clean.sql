-- pickUp Database Setup - Clean Version (Handles Existing Objects)
-- Run this in your Supabase SQL Editor

-- 1. Create custom types (if they don't exist)
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('rider', 'driver', 'both');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE document_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE ride_status AS ENUM ('requested', 'accepted', 'en_route', 'arrived', 'in_progress', 'completed', 'canceled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE subscription_status AS ENUM ('active', 'past_due', 'canceled', 'expired');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Create profiles table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    full_name TEXT,
    avatar_url TEXT,
    role user_role NOT NULL DEFAULT 'rider',
    current_location JSONB, -- { lat, lng, accuracy, updated_at }
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create vehicles table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS public.vehicles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    driver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    make TEXT NOT NULL,
    model TEXT NOT NULL,
    year INTEGER NOT NULL,
    color TEXT NOT NULL,
    plate TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create rides table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS public.rides (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    rider_id UUID REFERENCES public.profiles(id) NOT NULL,
    driver_id UUID REFERENCES public.profiles(id),
    origin JSONB NOT NULL,
    destination JSONB NOT NULL,
    distance_km NUMERIC,
    duration_min NUMERIC,
    est_price_cents INTEGER,
    final_price_cents INTEGER,
    status ride_status DEFAULT 'requested',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Create ratings table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS public.ratings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    ride_id UUID REFERENCES public.rides(id) ON DELETE CASCADE,
    rater_id UUID REFERENCES public.profiles(id) NOT NULL,
    ratee_id UUID REFERENCES public.profiles(id) NOT NULL,
    stars INTEGER CHECK (stars >= 1 AND stars <= 5),
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Create driver subscriptions table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS public.driver_subscriptions (
    driver_id UUID REFERENCES public.profiles(id) PRIMARY KEY,
    status subscription_status DEFAULT 'expired',
    renews_at TIMESTAMPTZ,
    product_id TEXT,
    last_location JSONB, -- { lat, lng, updated_at }
    is_online BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_subscriptions ENABLE ROW LEVEL SECURITY;

-- 8. Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Drivers can manage own vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Users can view own rides" ON public.rides;
DROP POLICY IF EXISTS "Riders can create rides" ON public.rides;
DROP POLICY IF EXISTS "Riders and drivers can update rides" ON public.rides;
DROP POLICY IF EXISTS "Ride participants can view ratings" ON public.ratings;
DROP POLICY IF EXISTS "Ride participants can create ratings" ON public.ratings;
DROP POLICY IF EXISTS "Drivers can view own subscription" ON public.driver_subscriptions;
DROP POLICY IF EXISTS "Service role can manage subscriptions" ON public.driver_subscriptions;

-- 9. Create RLS policies
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Drivers can manage own vehicles" ON public.vehicles FOR ALL USING (auth.uid() = driver_id);

CREATE POLICY "Users can view own rides" ON public.rides FOR SELECT USING (auth.uid() = rider_id OR auth.uid() = driver_id);
CREATE POLICY "Riders can create rides" ON public.rides FOR INSERT WITH CHECK (auth.uid() = rider_id);
CREATE POLICY "Riders and drivers can update rides" ON public.rides FOR UPDATE USING (auth.uid() = rider_id OR auth.uid() = driver_id);

CREATE POLICY "Ride participants can view ratings" ON public.ratings FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.rides WHERE rides.id = ratings.ride_id AND (rides.rider_id = auth.uid() OR rides.driver_id = auth.uid()))
);
CREATE POLICY "Ride participants can create ratings" ON public.ratings FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.rides WHERE rides.id = ratings.ride_id AND (rides.rider_id = auth.uid() OR rides.driver_id = auth.uid()))
);

CREATE POLICY "Drivers can view own subscription" ON public.driver_subscriptions FOR SELECT USING (auth.uid() = driver_id);
CREATE POLICY "Service role can manage subscriptions" ON public.driver_subscriptions FOR ALL USING (auth.role() = 'service_role');

-- 10. Set replica identity for realtime
ALTER TABLE public.rides REPLICA IDENTITY FULL;

-- 11. Create or replace functions
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, role)
    VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', 'rider')
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 12. Drop existing triggers if they exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS handle_updated_at_rides ON public.rides;
DROP TRIGGER IF EXISTS handle_updated_at_driver_subscriptions ON public.driver_subscriptions;

-- 13. Create triggers
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER handle_updated_at_rides
    BEFORE UPDATE ON public.rides
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at_driver_subscriptions
    BEFORE UPDATE ON public.driver_subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Setup complete! 🎉
-- Your pickUp app database is now ready!
