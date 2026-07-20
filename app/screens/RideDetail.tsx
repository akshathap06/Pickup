import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { useAuth } from '../state/useAuth';
import { useRide } from '../state/useRide';
import { RideCard } from '../components/RideCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { Map } from '../components/Map';
import { Ride } from '../lib/supabase';

type RideDetailRouteParams = {
  RideDetail: {
    rideId: string;
  };
};

type RideDetailRouteProp = RouteProp<RideDetailRouteParams, 'RideDetail'>;

export const RideDetail: React.FC = () => {
  const route = useRoute<RideDetailRouteProp>();
  const { rideId } = route.params;
  
  const { user, profile } = useAuth();
  const { 
    currentRide, 
    loading, 
    error, 
    updateRideStatus,
    subscribeToCurrentRide 
  } = useRide();

  const [ride, setRide] = useState<Ride | null>(null);

  useEffect(() => {
    // Subscribe to ride updates
    const unsubscribe = subscribeToCurrentRide(rideId);
    
    // In a real app, you'd fetch the ride details here
    // For now, we'll use currentRide if it matches the rideId
    if (currentRide && currentRide.id === rideId) {
      setRide(currentRide);
    }

    return unsubscribe;
  }, [rideId, currentRide, subscribeToCurrentRide]);

  const handleUpdateStatus = async (status: Ride['status']) => {
    const { error } = await updateRideStatus(rideId, status);
    if (error) {
      Alert.alert('Error', error);
    }
  };

  const handleCancelRide = async () => {
    Alert.alert(
      'Cancel Ride',
      'Are you sure you want to cancel this ride?',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Yes', 
          style: 'destructive',
          onPress: () => handleUpdateStatus('canceled')
        },
      ]
    );
  };

  const getStatusDescription = (status: Ride['status']) => {
    switch (status) {
      case 'requested':
        return 'Your ride request is being processed. We\'re looking for a nearby driver.';
      case 'accepted':
        return 'Great! A driver has accepted your ride. They\'re on their way to pick you up.';
      case 'en_route':
        return 'Your driver is on the way to your pickup location.';
      case 'arrived':
        return 'Your driver has arrived at the pickup location.';
      case 'in_progress':
        return 'You\'re on your way to your destination. Enjoy your ride!';
      case 'completed':
        return 'Your ride has been completed. Thank you for using pickUp!';
      case 'canceled':
        return 'This ride has been canceled.';
      default:
        return '';
    }
  };

  const renderActionButtons = () => {
    if (!ride || !user) return null;

    const isRider = ride.rider_id === user.id;
    const isDriver = ride.driver_id === user.id;

    if (isRider) {
      // Rider actions
      if (ride.status === 'requested') {
        return (
          <PrimaryButton
            title="Cancel Ride"
            onPress={handleCancelRide}
            variant="ghost"
            style={styles.actionButton}
          />
        );
      }
      return null;
    }

    if (isDriver) {
      // Driver actions
      switch (ride.status) {
        case 'accepted':
          return (
            <PrimaryButton
              title="Start Trip"
              onPress={() => handleUpdateStatus('en_route')}
              style={styles.actionButton}
            />
          );
        case 'en_route':
          return (
            <PrimaryButton
              title="Arrived"
              onPress={() => handleUpdateStatus('arrived')}
              style={styles.actionButton}
            />
          );
        case 'arrived':
          return (
            <PrimaryButton
              title="Start Ride"
              onPress={() => handleUpdateStatus('in_progress')}
              style={styles.actionButton}
            />
          );
        case 'in_progress':
          return (
            <PrimaryButton
              title="Complete Ride"
              onPress={() => handleUpdateStatus('completed')}
              style={styles.actionButton}
            />
          );
        default:
          return null;
      }
    }

    return null;
  };

  if (!ride) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Ride Details</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading ride details...</Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Ride Details</Text>
      </View>

      <View style={styles.mapContainer}>
        <Map
          markers={[
            {
              id: 'origin',
              coordinate: {
                latitude: ride.origin.lat,
                longitude: ride.origin.lng,
              },
              title: 'Pickup',
            },
            {
              id: 'destination',
              coordinate: {
                latitude: ride.destination.lat,
                longitude: ride.destination.lng,
              },
              title: 'Destination',
            },
          ]}
        />
      </View>

      <View style={styles.rideCardContainer}>
        <RideCard
          ride={ride}
          userRole={profile?.role === 'driver' ? 'driver' : 'rider'}
          showActions={false}
        />
      </View>

      <View style={styles.statusContainer}>
        <Text style={styles.statusTitle}>Status</Text>
        <Text style={styles.statusDescription}>
          {getStatusDescription(ride.status)}
        </Text>
      </View>

      {ride.distance_km && ride.duration_min && (
        <View style={styles.detailsContainer}>
          <Text style={styles.detailsTitle}>Trip Details</Text>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Distance</Text>
            <Text style={styles.detailValue}>
              {ride.distance_km.toFixed(1)} km
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Estimated Duration</Text>
            <Text style={styles.detailValue}>
              {Math.round(ride.duration_min)} minutes
            </Text>
          </View>
          
          {ride.est_price_cents && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Estimated Price</Text>
              <Text style={styles.detailValue}>
                ${(ride.est_price_cents / 100).toFixed(2)}
              </Text>
            </View>
          )}
          
          {ride.final_price_cents && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Final Price</Text>
              <Text style={styles.detailValue}>
                ${(ride.final_price_cents / 100).toFixed(2)}
              </Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.actionsContainer}>
        {renderActionButtons()}
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </ScrollView>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#888888',
  },
  mapContainer: {
    height: 250,
    marginHorizontal: 24,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
  },
  rideCardContainer: {
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  statusContainer: {
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  statusDescription: {
    fontSize: 16,
    color: '#888888',
    lineHeight: 22,
  },
  detailsContainer: {
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  detailsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#222222',
  },
  detailLabel: {
    fontSize: 16,
    color: '#888888',
  },
  detailValue: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '600',
  },
  actionsContainer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  actionButton: {
    width: '100%',
    marginTop: 16,
  },
  errorContainer: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    textAlign: 'center',
  },
});
