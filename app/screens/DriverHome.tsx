import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
  Switch,
} from 'react-native';
import { useAuth } from '../state/useAuth';
import { useRide } from '../state/useRide';
import { isDriverActive, presentPaywall } from '../lib/purchases';
import { RideCard } from '../components/RideCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { Map } from '../components/Map';
import { getCurrentLocation, LocationCoords, startLocationTracking } from '../lib/location';

interface DriverHomeProps {
  navigation: any;
}

export const DriverHome: React.FC<DriverHomeProps> = ({ navigation }) => {
  const [isOnline, setIsOnline] = useState(false);
  const [driverLocation, setDriverLocation] = useState<LocationCoords | null>(null);
  const locationTrackerRef = useRef<{ start: () => Promise<void>; stop: () => void } | null>(null);
  
  const { user, profile } = useAuth();
  const { 
    availableRides, 
    loading, 
    error, 
    acceptRide, 
    updateRideStatus,
    subscribeToRides,
    checkDriverSubscription 
  } = useRide();

  useEffect(() => {
    // Get current location
    getCurrentLocation().then(location => {
      if (location) {
        setDriverLocation(location);
      }
    });

    // Subscribe to available rides
    if (user && (profile?.role === 'driver' || profile?.role === 'both')) {
      const unsubscribe = subscribeToRides(user.id, profile.role);
      return unsubscribe;
    }
  }, [user, profile, subscribeToRides]);

  useEffect(() => {
    // Initialize location tracking when user goes online
    if (isOnline && user && profile?.role) {
      locationTrackerRef.current = startLocationTracking(
        user.id,
        profile.role as 'rider' | 'driver',
        (location) => {
          setDriverLocation(location);
          console.log('Location updated:', location);
        },
        {
          accuracy: 'high' as any,
          timeInterval: 5000, // 5 seconds
          distanceInterval: 10, // 10 meters
        }
      );

      // Start tracking
      locationTrackerRef.current.start();

      return () => {
        if (locationTrackerRef.current) {
          locationTrackerRef.current.stop();
        }
      };
    } else if (locationTrackerRef.current) {
      // Stop tracking when going offline
      locationTrackerRef.current.stop();
    }
  }, [isOnline, user, profile]);

  const handleToggleOnline = async () => {
    if (!user) return;

    if (!isOnline) {
      // Going online - check subscription
      const subscriptionData = await checkDriverSubscription(user.id);
      
      if (!subscriptionData.active) {
        // Show paywall
        const success = await presentPaywall();
        if (!success) {
          Alert.alert(
            'Subscription Required',
            'You need an active driver subscription to go online. Please subscribe to continue.',
            [{ text: 'OK' }]
          );
          return;
        }
      }
    }

    setIsOnline(!isOnline);
  };

  const handleAcceptRide = async (rideId: string) => {
    if (!user) return;

    const { error } = await acceptRide(rideId, user.id);
    if (error) {
      Alert.alert('Error', error);
    } else {
      Alert.alert('Success', 'Ride accepted!');
    }
  };

  const handleDeclineRide = async (rideId: string) => {
    // Remove from available rides (in a real app, you might want to track declined rides)
    Alert.alert('Ride Declined', 'The ride has been declined.');
  };

  const handleUpdateRideStatus = async (rideId: string, status: any) => {
    const { error } = await updateRideStatus(rideId, status);
    if (error) {
      Alert.alert('Error', error);
    }
  };

  const renderAvailableRides = () => {
    if (availableRides.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateTitle}>No rides available</Text>
          <Text style={styles.emptyStateText}>
            {isOnline 
              ? 'Waiting for ride requests...' 
              : 'Go online to see available rides'
            }
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.ridesList}>
        <Text style={styles.ridesListTitle}>Available Rides</Text>
        {availableRides.map((ride) => (
          <RideCard
            key={ride.id}
            ride={ride}
            userRole="driver"
            showActions={true}
            onAccept={() => handleAcceptRide(ride.id)}
            onDecline={() => handleDeclineRide(ride.id)}
          />
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Driver Mode</Text>
        <Text style={styles.subtitle}>
          {isOnline ? 'You\'re online' : 'You\'re offline'}
        </Text>
      </View>

      <View style={styles.onlineToggle}>
        <View style={styles.toggleContainer}>
          <Text style={styles.toggleLabel}>
            {isOnline ? 'Go Offline' : 'Go Online'}
          </Text>
          <Switch
            value={isOnline}
            onValueChange={handleToggleOnline}
            trackColor={{ false: '#222222', true: '#ffffff' }}
            thumbColor={isOnline ? '#000000' : '#ffffff'}
          />
        </View>
      </View>

      <View style={styles.mapContainer}>
        <Map
          center={driverLocation ?? undefined}
          markers={driverLocation ? [{
            id: 'driver',
            coordinate: driverLocation,
            title: 'Your Location',
          }] : []}
        />
      </View>

      <ScrollView style={styles.content}>
        {isOnline ? renderAvailableRides() : (
          <View style={styles.offlineState}>
            <Text style={styles.offlineTitle}>Go Online to Start Driving</Text>
            <Text style={styles.offlineText}>
              Switch to online mode to receive ride requests from passengers.
            </Text>
            <PrimaryButton
              title="Go Online"
              onPress={handleToggleOnline}
              style={styles.goOnlineButton}
            />
          </View>
        )}

        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 16,
    color: '#888888',
    marginTop: 4,
  },
  onlineToggle: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111111',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
  },
  toggleLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  mapContainer: {
    height: 200,
    marginHorizontal: 24,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#888888',
    textAlign: 'center',
    lineHeight: 22,
  },
  ridesList: {
    paddingBottom: 20,
  },
  ridesListTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
  },
  offlineState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  offlineTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
    textAlign: 'center',
  },
  offlineText: {
    fontSize: 16,
    color: '#888888',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  goOnlineButton: {
    width: '100%',
  },
  errorContainer: {
    paddingVertical: 16,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    textAlign: 'center',
  },
});
