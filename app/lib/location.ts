import * as Location from 'expo-location';
import { supabase } from './supabase';

export interface LocationCoords {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp?: number;
}

export interface LocationUpdate {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
  userId: string;
  userRole: 'rider' | 'driver';
}

export const requestLocationPermission = async (): Promise<boolean> => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.warn('Location permission denied');
      return false;
    }

    const backgroundStatus = await Location.requestBackgroundPermissionsAsync();
    if (backgroundStatus.status !== 'granted') {
      console.warn('Background location permission denied');
    }

    return true;
  } catch (error) {
    console.error('Error requesting location permission:', error);
    return false;
  }
};

export const getCurrentLocation = async (): Promise<LocationCoords | null> => {
  try {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      console.warn('Location permission not granted');
      return null;
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
      maximumAge: 10000, // Accept location up to 10 seconds old
      timeout: 15000, // 15 second timeout
    });

    const coords = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy,
      timestamp: location.timestamp,
    };

    console.log('Successfully got current location:', coords);
    return coords;
  } catch (error) {
    console.error('Error getting current location:', error);
    return null;
  }
};

export const watchLocation = async (
  callback: (location: LocationCoords) => void
): Promise<Location.LocationSubscription | null> => {
  try {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      return null;
    }

    const subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 10,
      },
      (location) => {
        callback({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy,
          timestamp: location.timestamp,
        });
      }
    );

    return subscription;
  } catch (error) {
    console.error('Error watching location:', error);
    return null;
  }
};

export const startLocationTracking = (
  userId: string,
  userRole: 'rider' | 'driver',
  onLocationUpdate: (location: LocationCoords) => void,
  options: {
    accuracy?: Location.Accuracy;
    timeInterval?: number;
    distanceInterval?: number;
  } = {}
) => {
  const {
    accuracy = Location.Accuracy.High,
    timeInterval = 5000, // 5 seconds
    distanceInterval = 10, // 10 meters
  } = options;

  let subscription: Location.LocationSubscription | null = null;

  const startTracking = async () => {
    try {
      // Request permissions
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      if (foregroundStatus !== 'granted') {
        throw new Error('Foreground location permission not granted');
      }

      // Request background permission for drivers
      if (userRole === 'driver') {
        const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
        if (backgroundStatus !== 'granted') {
          console.warn('Background location permission not granted - tracking limited to foreground');
        }
      }

      subscription = await Location.watchPositionAsync(
        {
          accuracy,
          timeInterval,
          distanceInterval,
        },
        async (location) => {
          const locationData: LocationCoords = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
            timestamp: location.timestamp,
          };

          // Call the callback
          onLocationUpdate(locationData);

          // Update user location in database (for real-time tracking)
          await updateUserLocation(userId, locationData, userRole);
        }
      );

      console.log('Location tracking started');
    } catch (error) {
      console.error('Error starting location tracking:', error);
    }
  };

  const stopTracking = () => {
    if (subscription) {
      subscription.remove();
      subscription = null;
      console.log('Location tracking stopped');
    }
  };

  return {
    start: startTracking,
    stop: stopTracking,
  };
};

export const updateUserLocation = async (
  userId: string,
  location: LocationCoords,
  userRole: 'rider' | 'driver'
) => {
  try {
    // Update user's current location in database
    const { error } = await supabase
      .from('profiles')
      .update({
        current_location: {
          lat: location.latitude,
          lng: location.longitude,
          accuracy: location.accuracy,
          updated_at: new Date().toISOString(),
        },
      })
      .eq('id', userId);

    if (error) {
      console.error('Error updating user location:', error);
    }

    // For drivers, also update their availability status location
    if (userRole === 'driver') {
      const { error: driverError } = await supabase
        .from('driver_subscriptions')
        .update({
          last_location: {
            lat: location.latitude,
            lng: location.longitude,
            updated_at: new Date().toISOString(),
          },
        })
        .eq('driver_id', userId)
        .eq('status', 'active');

      if (driverError) {
        console.error('Error updating driver location:', driverError);
      }
    }
  } catch (error) {
    console.error('Error updating user location:', error);
  }
};

export const getNearbyDrivers = async (
  riderLocation: LocationCoords,
  radiusKm: number = 5
): Promise<any[]> => {
  try {
    const { data, error } = await supabase
      .from('driver_subscriptions')
      .select(`
        *,
        profiles!inner(
          id,
          full_name,
          current_location
        )
      `)
      .eq('status', 'active')
      .not('last_location', 'is', null);

    if (error) {
      console.error('Error fetching nearby drivers:', error);
      return [];
    }

    // Filter drivers within radius
    const nearbyDrivers = data.filter((driver) => {
      const driverLocation = driver.last_location;
      if (!driverLocation) return false;

      const distance = calculateDistance(
        riderLocation,
        { latitude: driverLocation.lat, longitude: driverLocation.lng }
      );

      return distance <= radiusKm;
    });

    return nearbyDrivers;
  } catch (error) {
    console.error('Error getting nearby drivers:', error);
    return [];
  }
};

// Helper function to calculate distance between two points
export const calculateDistance = (
  point1: LocationCoords,
  point2: LocationCoords
): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (point2.latitude - point1.latitude) * Math.PI / 180;
  const dLon = (point2.longitude - point1.longitude) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(point1.latitude * Math.PI / 180) * Math.cos(point2.latitude * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

// Get route information using Apple Maps directions
export const getRouteInfo = async (
  origin: LocationCoords,
  destination: LocationCoords
): Promise<{ distance: number; duration: number } | null> => {
  try {
    // Use Apple Maps directions API
    const originStr = `${origin.latitude},${origin.longitude}`;
    const destStr = `${destination.latitude},${destination.longitude}`;
    
    // For now, we'll use a more accurate calculation
    // In production, you'd integrate with Apple Maps Directions API or Google Directions API
    const straightLineDistance = calculateDistance(origin, destination);
    
    // Estimate actual driving distance (typically 1.2-1.4x straight line distance in cities)
    const drivingDistance = straightLineDistance * 1.3;
    
    // Estimate driving time based on average city speeds
    const averageSpeedKmh = 25; // Average city driving speed
    const drivingTimeMinutes = (drivingDistance / averageSpeedKmh) * 60;
    
    console.log('Route calculation:', {
      origin: originStr,
      destination: destStr,
      straightLineDistance: `${straightLineDistance.toFixed(2)}km`,
      drivingDistance: `${drivingDistance.toFixed(2)}km`,
      drivingTime: `${drivingTimeMinutes.toFixed(1)}min`
    });
    
    return {
      distance: drivingDistance,
      duration: Math.max(drivingTimeMinutes, 2), // Minimum 2 minutes
    };
  } catch (error) {
    console.error('Error getting route info:', error);
    return null;
  }
};

// Validate coordinates
export const validateCoordinates = (coords: LocationCoords): boolean => {
  return (
    coords &&
    typeof coords.latitude === 'number' &&
    typeof coords.longitude === 'number' &&
    !isNaN(coords.latitude) &&
    !isNaN(coords.longitude) &&
    coords.latitude >= -90 &&
    coords.latitude <= 90 &&
    coords.longitude >= -180 &&
    coords.longitude <= 180
  );
};

// Future: Background location updates for drivers
export const startBackgroundLocationUpdates = async (): Promise<void> => {
  // TODO: Implement background location updates
  // This would require additional setup for background tasks
  console.log('Background location updates not yet implemented');
};

export const stopBackgroundLocationUpdates = async (): Promise<void> => {
  // TODO: Stop background location updates
  console.log('Stop background location updates not yet implemented');
};
