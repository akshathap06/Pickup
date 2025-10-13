# pickUp - Uber-style Ride Sharing App

A complete Expo React Native iOS app with Supabase backend, featuring rider and driver functionality, subscription-based driver access, and real-time ride tracking.

## 🚀 Features

- **Dual Mode**: Switch between rider and driver roles
- **Real-time Updates**: Live ride status updates using Supabase Realtime
- **Subscription System**: Monthly driver subscriptions via RevenueCat
- **Price Estimation**: Dynamic pricing based on distance and duration
- **Location Services**: GPS tracking and route optimization
- **Modern UI**: Black/white theme with clean, minimal design
- **Edge Functions**: Serverless backend for pricing and subscription management

## 📱 Screenshots

_Screenshots will be added here showing the app's interface_

## 🛠 Tech Stack

### Frontend

- **Expo SDK 51+** - React Native framework
- **TypeScript** - Type safety and better development experience
- **React Navigation** - Native stack navigation
- **NativeWind** - Tailwind CSS for React Native
- **React Native Maps** - Map integration
- **RevenueCat** - In-app subscription management
- **MMKV** - Local storage for app state

### Backend

- **Supabase** - Authentication, database, realtime, storage
- **PostgreSQL** - Database with Row Level Security
- **Edge Functions** - Serverless TypeScript functions
- **Mapbox** - Route calculation and geocoding

### Services

- **RevenueCat** - Subscription management and Apple IAP
- **Mapbox** - Maps and directions API
- **Expo Notifications** - Push notifications

## 📋 Prerequisites

- Node.js 18+
- iOS Simulator or physical iOS device
- Supabase account
- Mapbox account
- RevenueCat account
- Apple Developer account (for production)

## 🚀 Quick Start

### 1. Clone and Setup

```bash
git clone <repository-url>
cd PickUp
chmod +x scripts/setup.sh
./scripts/setup.sh
```

### 2. Environment Configuration

Copy the environment template and fill in your API keys:

```bash
cp env.example .env
```

Update `.env` with your actual values:

```env
# Supabase Configuration
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Mapbox Configuration
EXPO_PUBLIC_MAPBOX_TOKEN=your_mapbox_access_token

# RevenueCat Configuration
EXPO_PUBLIC_RC_API_KEY=your_revenuecat_api_key

# Stripe Configuration (Optional)
EXPO_PUBLIC_STRIPE_PUBKEY=your_stripe_publishable_key
```

### 3. Configure app.json

Update the bundle identifier in `app.json`:

```json
{
  "expo": {
    "ios": {
      "bundleIdentifier": "com.yourcompany.pickup"
    }
  }
}
```

### 4. Database Setup

1. Create a new Supabase project
2. Run the SQL schema from `server/schema.sql` in your Supabase SQL editor
3. Enable Row Level Security on all tables
4. Set up the triggers and functions

### 5. Deploy Edge Functions

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Deploy functions
supabase functions deploy price-quote
supabase functions deploy enforce-driver-sub
supabase functions deploy webhook-revenuecat
```

### 6. Start Development

```bash
expo start
```

Press `i` to open iOS simulator.

## 🗄 Database Schema

The app uses the following main tables:

- **profiles** - User profiles with role management
- **vehicles** - Driver vehicle information
- **driver_docs** - Document verification
- **rides** - Ride requests and tracking
- **ratings** - User feedback system
- **driver_subscriptions** - Subscription status

See `server/schema.sql` for the complete schema with RLS policies.

## 🔧 Edge Functions

### Price Quote (`price-quote`)

- Calculates ride pricing based on distance and duration
- Uses Mapbox Directions API for route calculation
- Returns estimated price in cents

**Usage:**

```bash
curl -X POST https://your-project.supabase.co/functions/v1/price-quote \
  -H "Authorization: Bearer your-anon-key" \
  -H "Content-Type: application/json" \
  -d '{
    "origin": {"lat": 37.7749, "lng": -122.4194},
    "destination": {"lat": 37.7849, "lng": -122.4094}
  }'
```

### Driver Subscription Check (`enforce-driver-sub`)

- Verifies driver subscription status
- Returns active status and renewal date

### RevenueCat Webhook (`webhook-revenuecat`)

- Handles subscription events from RevenueCat
- Updates driver subscription status in database

## 💳 RevenueCat Setup

1. Create a RevenueCat account
2. Set up your iOS app
3. Create a product: `driver_pro_monthly` ($9.99/month)
4. Create an entitlement: `driver_pro`
5. Configure webhook URL: `https://your-project.supabase.co/functions/v1/webhook-revenuecat`
6. Set webhook secret in environment variables

## 🗺 Mapbox Setup

1. Create a Mapbox account
2. Generate an access token with appropriate permissions
3. Add the token to your `.env` file
4. Configure the token in your Mapbox project settings

## 📱 iOS Configuration

The app requires the following iOS permissions:

- **Location (When In Use)** - For ride requests and tracking
- **Location (Always)** - For driver background tracking
- **Background Location** - For driver location updates

These are configured in `app.json` and will prompt the user when needed.

## 🚀 Deployment

### Development Build

```bash
expo build:ios
```

### Production Build with EAS

```bash
# Install EAS CLI
npm install -g eas-cli

# Configure EAS
eas build:configure

# Build for production
eas build --platform ios
```

## 🔒 Security

- Row Level Security (RLS) enabled on all database tables
- API keys stored securely in environment variables
- User authentication handled by Supabase Auth
- Driver subscription verification before going online

## 🧪 Testing

### Edge Functions

Use the HTTP files in `server/examples/` to test your edge functions:

- `price-quote.http` - Test pricing calculations
- `enforce-driver-sub.http` - Test subscription checks
- `webhook-revenuecat.http` - Test webhook handling

### App Testing

1. Create test accounts with different roles
2. Test ride flow from request to completion
3. Verify subscription enforcement for drivers
4. Test real-time updates between rider and driver

## 📈 Pricing Model

- **Base Fare**: $2.00 (200 cents)
- **Per Kilometer**: $1.25 (125 cents/km)
- **Per Minute**: $0.25 (25 cents/min)

Example: 5km, 15min ride = $2.00 + $6.25 + $3.75 = $12.00

## 🔄 Real-time Features

- New ride requests appear instantly for drivers
- Ride status updates in real-time
- Driver location tracking (future enhancement)
- Push notifications for ride events

## 📝 API Documentation

### Supabase Client

```typescript
import { supabase } from "./app/lib/supabase";

// Create a ride
const { data, error } = await supabase.from("rides").insert({
  rider_id: user.id,
  origin: { lat: 37.7749, lng: -122.4194, address: "San Francisco" },
  destination: { lat: 37.7849, lng: -122.4094, address: "Oakland" },
  // ... other fields
});
```

### Edge Functions

```typescript
// Get price quote
const response = await fetch(`${SUPABASE_URL}/functions/v1/price-quote`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${ANON_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ origin, destination }),
});
```

## 🐛 Troubleshooting

### Common Issues

1. **Metro bundler issues**: Clear cache with `expo start -c`
2. **iOS simulator not opening**: Try `expo start --ios`
3. **Location permissions**: Check iOS simulator settings
4. **Supabase connection**: Verify environment variables

### Debug Mode

Enable debug logging by setting environment variables:

```env
EXPO_PUBLIC_DEBUG=true
```

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support, please open an issue in the GitHub repository or contact the development team.

## 🔮 Future Enhancements

- [ ] Real-time driver location tracking
- [ ] Push notifications for ride events
- [ ] Payment integration with Stripe
- [ ] Driver earnings dashboard
- [ ] Ride history and analytics
- [ ] Multi-language support
- [ ] Dark mode preferences
- [ ] Accessibility improvements

---

Built with ❤️ using Expo, React Native, and Supabase.
