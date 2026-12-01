import { useState, useEffect, useCallback } from 'react';
import { supabase, Ride } from '../lib/supabase';
import { getClientPriceQuote, getPricingBreakdown } from '../lib/pricing';

interface RideState {
  currentRide: Ride | null;
  availableRides: Ride[];
  loading: boolean;
  error: string | null;
}

export const useRide = () => {
  const [state, setState] = useState<RideState>({
    currentRide: null,
    availableRides: [],
    loading: false,
    error: null,
  });

  const setError = (error: string | null) => {
    setState(prev => ({ ...prev, error }));
  };

  const setLoading = (loading: boolean) => {
    setState(prev => ({ ...prev, loading }));
  };

  const createRide = async (rideData: {
    origin: { lat: number; lng: number; address: string };
    destination: { lat: number; lng: number; address: string };
    distance_km: number;
    duration_min: number;
    est_price_cents: number;
    rider_id: string;
  }) => {
    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase
        .from('rides')
        .insert([rideData])
        .select()
        .single();

      if (error) {
        throw error;
      }

      setState(prev => ({ ...prev, currentRide: data }));
      return { data, error: null };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create ride';
      setError(errorMessage);
      return { data: null, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const acceptRide = async (rideId: string, driverId: string) => {
    setLoading(true);
    setError(null);

    try {
      // Atomic server-side accept (see server/migrations/001_ride_lifecycle.sql):
      // only one driver can claim a ride, even if several tap "Accept" at once.
      // The driver is taken from the signed-in session, so driverId is not sent.
      const { data, error } = await supabase.rpc('accept_ride', {
        p_ride_id: rideId,
      });

      if (error) {
        throw error;
      }

      // Remove from available rides
      setState(prev => ({
        ...prev,
        availableRides: prev.availableRides.filter(ride => ride.id !== rideId),
      }));

      return { data, error: null };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to accept ride';
      setError(errorMessage);
      return { data: null, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const updateRideStatus = async (rideId: string, status: Ride['status']) => {
    setLoading(true);
    setError(null);

    try {
      const updateData: any = { status };
      
      // Set final price when completing ride
      if (status === 'completed') {
        const currentRide = state.currentRide;
        if (currentRide && currentRide.est_price_cents) {
          updateData.final_price_cents = currentRide.est_price_cents;
        }
      }

      const { data, error } = await supabase
        .from('rides')
        .update(updateData)
        .eq('id', rideId)
        .select()
        .single();

      if (error) {
        throw error;
      }

      setState(prev => ({
        ...prev,
        currentRide: prev.currentRide?.id === rideId ? data : prev.currentRide,
      }));

      return { data, error: null };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update ride status';
      setError(errorMessage);
      return { data: null, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const cancelRide = async (rideId: string) => {
    return updateRideStatus(rideId, 'canceled');
  };

    const getPriceQuote = async (origin: { lat: number; lng: number }, destination: { lat: number; lng: number }) => {
      setLoading(true);
      setError(null);

      // Validate coordinates first with detailed logging
      console.log('Validating coordinates:', {
        origin: origin,
        destination: destination,
        originLatType: typeof origin?.lat,
        originLngType: typeof origin?.lng,
        destLatType: typeof destination?.lat,
        destLngType: typeof destination?.lng,
        originLatNaN: isNaN(origin?.lat),
        originLngNaN: isNaN(origin?.lng),
        destLatNaN: isNaN(destination?.lat),
        destLngNaN: isNaN(destination?.lng)
      });

      if (!origin || !destination) {
        console.error('Missing origin or destination object:', { origin, destination });
        setLoading(false);
        return { data: null, error: 'Missing location data' };
      }

      if (typeof origin.lat !== 'number' || typeof origin.lng !== 'number' ||
          typeof destination.lat !== 'number' || typeof destination.lng !== 'number') {
        console.error('Invalid coordinate types:', { 
          originLatType: typeof origin.lat, 
          originLngType: typeof origin.lng,
          destLatType: typeof destination.lat,
          destLngType: typeof destination.lng
        });
        setLoading(false);
        return { data: null, error: 'Invalid coordinate types' };
      }

      if (isNaN(origin.lat) || isNaN(origin.lng) || isNaN(destination.lat) || isNaN(destination.lng)) {
        console.error('NaN coordinates:', { 
          originLat: origin.lat, 
          originLng: origin.lng,
          destLat: destination.lat,
          destLng: destination.lng
        });
        setLoading(false);
        return { data: null, error: 'Invalid coordinate values' };
      }

      if (origin.lat < -90 || origin.lat > 90 || origin.lng < -180 || origin.lng > 180 ||
          destination.lat < -90 || destination.lat > 90 || destination.lng < -180 || destination.lng > 180) {
        console.error('Coordinates out of range:', { origin, destination });
        setLoading(false);
        return { data: null, error: 'Coordinates out of valid range' };
      }

      console.log('✅ Coordinates validation passed:', { origin, destination });

      console.log('getPriceQuote called with valid coordinates:', {
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: destination.lat, lng: destination.lng }
      });

      try {
        // Try Edge Function first
        const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/price-quote`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ 
            origin: { lat: origin.lat, lng: origin.lng }, 
            destination: { lat: destination.lat, lng: destination.lng } 
          }),
        });

        if (response.ok) {
          const data = await response.json();
          console.log('Edge Function response:', data);
          return { data, error: null };
        }
        
        // Fallback to client-side calculation with preserved coordinates
        console.log('Edge Function not available, using client-side pricing with coordinates:', {
          origin: { lat: origin.lat, lng: origin.lng },
          destination: { lat: destination.lat, lng: destination.lng }
        });
        
        const clientQuote = await getClientPriceQuote(
          { latitude: origin.lat, longitude: origin.lng },
          { latitude: destination.lat, longitude: destination.lng },
          {
            timeOfDay: new Date(),
            surgeMultiplier: 1.0,
            trafficMultiplier: 1.0,
          }
        );
        
        console.log('Client-side quote result:', clientQuote);
        return { data: clientQuote, error: null };
      } catch (error) {
        // Fallback to client-side calculation on any error
        console.log('Using client-side pricing fallback due to error:', error);
        try {
          const clientQuote = await getClientPriceQuote(
            { latitude: origin.lat, longitude: origin.lng },
            { latitude: destination.lat, longitude: destination.lng },
            {
              timeOfDay: new Date(),
              surgeMultiplier: 1.0,
              trafficMultiplier: 1.0,
            }
          );
          console.log('Fallback client-side quote result:', clientQuote);
          return { data: clientQuote, error: null };
        } catch (fallbackError) {
          console.error('Fallback pricing failed:', fallbackError);
          const errorMessage = 'Failed to calculate price quote';
          setError(errorMessage);
          return { data: null, error: errorMessage };
        }
      } finally {
        setLoading(false);
      }
    };

  const checkDriverSubscription = async (driverId: string) => {
    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/enforce-driver-sub`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ driver_id: driverId }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to check driver subscription:', error);
      return { active: false, status: 'expired', renews_at: null };
    }
  };

  const subscribeToRides = useCallback((userId: string, userRole: 'rider' | 'driver' | 'both') => {
    let subscription: any;

    if (userRole === 'driver' || userRole === 'both') {
      // Subscribe to new rides (where driver_id is null)
      subscription = supabase
        .channel('available_rides')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'rides',
            filter: 'driver_id=is.null',
          },
          (payload) => {
            const newRide = payload.new as Ride;
            setState(prev => ({
              ...prev,
              availableRides: [...prev.availableRides, newRide],
            }));
          }
        )
        .subscribe();
    }

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, []);

  const subscribeToCurrentRide = useCallback((rideId: string) => {
    const subscription = supabase
      .channel(`ride_${rideId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rides',
          filter: `id=eq.${rideId}`,
        },
        (payload) => {
          const updatedRide = payload.new as Ride;
          setState(prev => ({
            ...prev,
            currentRide: prev.currentRide?.id === rideId ? updatedRide : prev.currentRide,
          }));
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return {
    ...state,
    createRide,
    acceptRide,
    updateRideStatus,
    cancelRide,
    getPriceQuote,
    checkDriverSubscription,
    subscribeToRides,
    subscribeToCurrentRide,
  };
};
