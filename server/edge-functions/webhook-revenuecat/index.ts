import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RevenueCatWebhook {
  api_version: string;
  event: {
    type: string;
    app_user_id: string;
    original_app_user_id?: string;
    product_id: string;
    period_type: string;
    purchased_at_ms: number;
    expiration_at_ms?: number;
    store: string;
    environment: string;
    entitlement_id: string;
    entitlement_ids: string[];
    is_family_share: boolean;
    transaction_id: string;
    original_transaction_id: string;
    price_in_purchased_currency: number;
    currency: string;
    subscriber_attributes: Record<string, any>;
  };
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Verify webhook secret (optional but recommended)
    const webhookSecret = Deno.env.get('REVENUECAT_WEBHOOK_SECRET');
    const providedSecret = req.headers.get('x-revenuecat-webhook-secret');
    
    if (webhookSecret && providedSecret !== webhookSecret) {
      return new Response('Unauthorized', { status: 401 });
    }

    const webhookData: RevenueCatWebhook = await req.json();
    
    if (!webhookData.event) {
      throw new Error('Invalid webhook payload');
    }

    // Create Supabase client with service role key
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { event } = webhookData;
    const driverId = event.app_user_id;

    // Determine subscription status based on event type
    let status: 'active' | 'past_due' | 'canceled' | 'expired' = 'expired';
    let renewsAt: string | null = null;

    switch (event.type) {
      case 'INITIAL_PURCHASE':
      case 'RENEWAL':
        status = 'active';
        if (event.expiration_at_ms) {
          renewsAt = new Date(event.expiration_at_ms).toISOString();
        }
        break;
      case 'CANCELLATION':
        status = 'canceled';
        if (event.expiration_at_ms) {
          renewsAt = new Date(event.expiration_at_ms).toISOString();
        }
        break;
      case 'EXPIRATION':
        status = 'expired';
        break;
      case 'BILLING_ISSUE':
        status = 'past_due';
        if (event.expiration_at_ms) {
          renewsAt = new Date(event.expiration_at_ms).toISOString();
        }
        break;
      default:
        console.log(`Unhandled event type: ${event.type}`);
        return new Response('OK', { status: 200 });
    }

    // Check if driver exists in profiles table
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', driverId)
      .single();

    if (!profile) {
      console.warn(`Driver profile not found for user: ${driverId}`);
      return new Response('OK', { status: 200 });
    }

    // Upsert driver subscription
    const { error } = await supabase
      .from('driver_subscriptions')
      .upsert({
        driver_id: driverId,
        status,
        renews_at: renewsAt,
        product_id: event.product_id,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'driver_id'
      });

    if (error) {
      throw new Error(`Failed to update subscription: ${error.message}`);
    }

    console.log(`Updated subscription for driver ${driverId}: ${status}`);

    return new Response('OK', { 
      headers: corsHeaders,
      status: 200 
    });

  } catch (error) {
    console.error('RevenueCat webhook error:', error);
    
    return new Response('Internal Server Error', { 
      headers: corsHeaders,
      status: 500 
    });
  }
});
