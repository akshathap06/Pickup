import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ride } from '../lib/supabase';
import { PrimaryButton } from './PrimaryButton';
import { formatPrice, formatDistance, formatDuration } from '../lib/pricing';

interface RideCardProps {
  ride: Ride;
  onAccept?: () => void;
  onDecline?: () => void;
  onUpdateStatus?: (status: Ride['status']) => void;
  showActions?: boolean;
  userRole?: 'rider' | 'driver';
}

export const RideCard: React.FC<RideCardProps> = ({
  ride,
  onAccept,
  onDecline,
  onUpdateStatus,
  showActions = true,
  userRole = 'driver',
}) => {
  const formatAddress = (address: string) => {
    if (address.length > 50) {
      return address.substring(0, 47) + '...';
    }
    return address;
  };

  const getStatusText = (status: Ride['status']) => {
    switch (status) {
      case 'requested':
        return 'New Request';
      case 'accepted':
        return 'Accepted';
      case 'en_route':
        return 'En Route';
      case 'arrived':
        return 'Arrived';
      case 'in_progress':
        return 'In Progress';
      case 'completed':
        return 'Completed';
      case 'canceled':
        return 'Canceled';
      default:
        return status;
    }
  };

  const getStatusColor = (status: Ride['status']) => {
    switch (status) {
      case 'requested':
        return '#ffffff';
      case 'accepted':
        return '#22c55e';
      case 'en_route':
        return '#3b82f6';
      case 'arrived':
        return '#f59e0b';
      case 'in_progress':
        return '#8b5cf6';
      case 'completed':
        return '#22c55e';
      case 'canceled':
        return '#ef4444';
      default:
        return '#ffffff';
    }
  };

  const renderDriverActions = () => {
    if (!showActions || userRole !== 'driver') return null;

    switch (ride.status) {
      case 'requested':
        return (
          <View style={styles.actionButtons}>
            <PrimaryButton
              title="Decline"
              onPress={onDecline || (() => {})}
              variant="ghost"
              style={styles.actionButton}
            />
            <PrimaryButton
              title="Accept"
              onPress={onAccept || (() => {})}
              style={styles.actionButton}
            />
          </View>
        );
      case 'accepted':
        return (
          <PrimaryButton
            title="Start Trip"
            onPress={() => onUpdateStatus?.('en_route')}
            style={styles.fullWidthButton}
          />
        );
      case 'en_route':
        return (
          <PrimaryButton
            title="Arrived"
            onPress={() => onUpdateStatus?.('arrived')}
            style={styles.fullWidthButton}
          />
        );
      case 'arrived':
        return (
          <PrimaryButton
            title="Start Ride"
            onPress={() => onUpdateStatus?.('in_progress')}
            style={styles.fullWidthButton}
          />
        );
      case 'in_progress':
        return (
          <PrimaryButton
            title="Complete Ride"
            onPress={() => onUpdateStatus?.('completed')}
            style={styles.fullWidthButton}
          />
        );
      default:
        return null;
    }
  };

  const renderRiderActions = () => {
    if (!showActions || userRole !== 'rider') return null;

    if (ride.status === 'requested') {
      return (
        <PrimaryButton
          title="Cancel Ride"
          onPress={() => onUpdateStatus?.('canceled')}
          variant="ghost"
          style={styles.fullWidthButton}
        />
      );
    }

    return null;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.statusText, { color: getStatusColor(ride.status) }]}>
          {getStatusText(ride.status)}
        </Text>
        {ride.est_price_cents && (
          <Text style={styles.priceText}>
            {formatPrice(ride.est_price_cents)}
          </Text>
        )}
      </View>

      <View style={styles.routeInfo}>
        <View style={styles.locationRow}>
          <View style={styles.locationDot} />
          <Text style={styles.locationText}>
            {formatAddress(ride.origin.address)}
          </Text>
        </View>
        
        <View style={styles.locationRow}>
          <View style={[styles.locationDot, styles.destinationDot]} />
          <Text style={styles.locationText}>
            {formatAddress(ride.destination.address)}
          </Text>
        </View>
      </View>

      {(ride.distance_km || ride.duration_min) && (
        <View style={styles.metaInfo}>
          {ride.distance_km && (
            <Text style={styles.metaText}>
              {formatDistance(ride.distance_km)}
            </Text>
          )}
          {ride.distance_km && ride.duration_min && (
            <Text style={styles.metaSeparator}>•</Text>
          )}
          {ride.duration_min && (
            <Text style={styles.metaText}>
              {formatDuration(ride.duration_min)}
            </Text>
          )}
        </View>
      )}

      {renderDriverActions()}
      {renderRiderActions()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#222222',
    borderRadius: 16,
    padding: 16,
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  priceText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  routeInfo: {
    marginBottom: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ffffff',
    marginRight: 12,
  },
  destinationDot: {
    backgroundColor: '#22c55e',
  },
  locationText: {
    flex: 1,
    fontSize: 14,
    color: '#ffffff',
    lineHeight: 20,
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  metaText: {
    fontSize: 14,
    color: '#888888',
  },
  metaSeparator: {
    fontSize: 14,
    color: '#888888',
    marginHorizontal: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
  },
  fullWidthButton: {
    width: '100%',
  },
});
