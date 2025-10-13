import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const requestSchema = z.object({
  driver_id: z.string().uuid(),
});

interface DriverSubscription {
  status: 'active' | 'past_due' | 'canceled' | 'expired';
  renews_at: string | null;
  product_id: string | null;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Create Supabase client with service role key for admin operations
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { driver_id } = requestSchema.parse(await req.json());

    // Query driver subscription
    const { data: subscription, error } = await supabase
      .from('driver_subscriptions')
      .select('status, renews_at, product_id')
      .eq('driver_id', driver_id)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      throw new Error(`Database error: ${error.message}`);
    }

    let active = false;
    let status: string = 'expired';
    let renews_at: string | null = null;

    if (subscription) {
      status = subscription.status;
      renews_at = subscription.renews_at;
      
      // Check if subscription is active
      if (subscription.status === 'active') {
        // If renews_at is set, check if it's in the future
        if (subscription.renews_at) {
          const renewalDate = new Date(subscription.renews_at);
          const now = new Date();
          active = renewalDate > now;
        } else {
          // If no renewal date, assume it's active
          active = true;
        }
      }
    }

    const response = {
      active,
      status,
      renews_at,
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('Driver subscription check error:', error);
    
    const errorResponse = {
      error: error.message || 'Failed to check driver subscription',
      active: false,
      status: 'expired',
      renews_at: null,
    };

    return new Response(JSON.stringify(errorResponse), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200, // Return 200 with error info instead of 400 for graceful handling
    });
  }
});
