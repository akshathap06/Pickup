import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Pricing constants - should match client-side constants
const PRICING_CONSTANTS = {
  BASE_FARE_CENTS: 200, // $2.00
  RATE_PER_KM_CENTS: 125, // $1.25 per km
  RATE_PER_MIN_CENTS: 25, // $0.25 per min
};

const MAPBOX_ACCESS_TOKEN = Deno.env.get('MAPBOX_ACCESS_TOKEN');

const requestSchema = z.object({
  origin: z.object({
    lat: z.number(),
    lng: z.number(),
  }),
  destination: z.object({
    lat: z.number(),
    lng: z.number(),
  }),
});

interface MapboxRoute {
  distance: number; // in meters
  duration: number; // in seconds
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { origin, destination } = requestSchema.parse(await req.json());

    if (!MAPBOX_ACCESS_TOKEN) {
      throw new Error('Mapbox access token not configured');
    }

    // Call Mapbox Directions API
    const directionsUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?access_token=${MAPBOX_ACCESS_TOKEN}&geometries=polyline&overview=full`;

    const directionsResponse = await fetch(directionsUrl);
    
    if (!directionsResponse.ok) {
      throw new Error(`Mapbox API error: ${directionsResponse.statusText}`);
    }

    const directionsData = await directionsResponse.json();
    
    if (!directionsData.routes || directionsData.routes.length === 0) {
      throw new Error('No route found');
    }

    const route: MapboxRoute = directionsData.routes[0];
    
    // Convert meters to kilometers and seconds to minutes
    const distanceKm = route.distance / 1000;
    const durationMin = route.duration / 60;

    // Calculate price using the same constants as client
    const baseFare = PRICING_CONSTANTS.BASE_FARE_CENTS;
    const distanceFare = Math.round(distanceKm * PRICING_CONSTANTS.RATE_PER_KM_CENTS);
    const timeFare = Math.round(durationMin * PRICING_CONSTANTS.RATE_PER_MIN_CENTS);
    
    const estPriceCents = baseFare + distanceFare + timeFare;

    const response = {
      distance_km: Math.round(distanceKm * 100) / 100,
      duration_min: Math.round(durationMin),
      est_price_cents: estPriceCents,
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('Price quote error:', error);
    
    const errorResponse = {
      error: error.message || 'Failed to calculate price quote',
    };

    return new Response(JSON.stringify(errorResponse), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
