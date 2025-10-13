# 🚀 Quick Supabase Setup Guide

## Step 1: Run Database Schema

1. **Go to your Supabase dashboard**: https://supabase.com/dashboard/project/wbkqbxvxdlhkeoaxpnpx
2. **Click "SQL Editor"** in the left sidebar
3. **Copy the entire contents** of `setup-database.sql` file
4. **Paste it into the SQL editor**
5. **Click "Run"** button

## Step 2: Test the Setup

The schema will create:

- ✅ **5 tables**: profiles, vehicles, rides, ratings, driver_subscriptions
- ✅ **4 custom types**: user_role, document_status, ride_status, subscription_status
- ✅ **Row Level Security** on all tables
- ✅ **Auto-profile creation** when users sign up
- ✅ **Real-time triggers** for ride updates

## Step 3: Verify Tables

After running the SQL, you should see these tables in your Supabase dashboard:

- `public.profiles`
- `public.vehicles`
- `public.rides`
- `public.ratings`
- `public.driver_subscriptions`

## Step 4: Test the App

Once the database is set up, your app will have:

- 🔐 **Authentication** - Sign up/Sign in working
- 📱 **Real-time updates** - Live ride status changes
- 💾 **Data persistence** - All user and ride data saved
- 🚕 **Full functionality** - Rider and driver features

## Quick Test

1. Run the SQL schema
2. Start the app: `npx expo start`
3. Press `i` to open iOS simulator
4. Try signing up with a test account
5. The app should work immediately!

---

**That's it! Your pickUp app is now fully connected to Supabase.** 🎉
