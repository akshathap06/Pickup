import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useAuth } from '../state/useAuth';
import { PrimaryButton } from '../components/PrimaryButton';
import { LocationCoords, getNearbyDrivers } from '../lib/location';
import { formatPrice } from '../lib/pricing';

interface DriverSelectionProps {
  navigation: any;
  route: {
    params: {
      fromLocation: LocationCoords;
      toLocation: LocationCoords;
      fromAddress: string;
      toAddress: string;
      priceQuote: {
        distance_km: number;
        duration_min: number;
        est_price_cents: number;
      };
    };
  };
}

interface DriverOption {
  id: string;
  name: string;
  rating: number;
  vehicle: string;
  price: number;
  eta: number; // minutes
  type: 'economy' | 'comfort' | 'premium';
  surgeMultiplier: number;
}

export const DriverSelection: React.FC<DriverSelectionProps> = ({ navigation, route }) => {
  const { fromLocation, toLocation, fromAddress, toAddress, priceQuote } = route.params;
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<DriverOption | null>(null);
  const [loading, setLoading] = useState(true);
  
  const { user } = useAuth();

  useEffect(() => {
    loadAvailableDrivers();
  }, []);

  const loadAvailableDrivers = async () => {
    setLoading(true);
    try {
      // Mock driver data - in production, this would come from your backend
      const mockDrivers: DriverOption[] = [
        {
          id: '1',
          name: 'Alex M.',
          rating: 4.8,
          vehicle: 'Toyota Camry 2020',
          price: priceQuote.est_price_cents,
          eta: 3,
          type: 'economy',
          surgeMultiplier: 1.0,
        },
        {
          id: '2',
          name: 'Sarah K.',
          rating: 4.9,
          vehicle: 'Honda Accord 2021',
          price: Math.round(priceQuote.est_price_cents * 1.2),
          eta: 5,
          type: 'comfort',
          surgeMultiplier: 1.2,
        },
        {
          id: '3',
          name: 'Mike R.',
          rating: 4.7,
          vehicle: 'Tesla Model 3 2022',
          price: Math.round(priceQuote.est_price_cents * 1.5),
          eta: 7,
          type: 'premium',
          surgeMultiplier: 1.5,
        },
        {
          id: '4',
          name: 'Emma L.',
          rating: 4.6,
          vehicle: 'Nissan Altima 2019',
          price: priceQuote.est_price_cents,
          eta: 4,
          type: 'economy',
          surgeMultiplier: 1.0,
        },
        {
          id: '5',
          name: 'David P.',
          rating: 4.9,
          vehicle: 'BMW 3 Series 2021',
          price: Math.round(priceQuote.est_price_cents * 1.4),
          eta: 6,
          type: 'premium',
          surgeMultiplier: 1.4,
        },
      ];

      setDrivers(mockDrivers);
    } catch (error) {
      console.error('Error loading drivers:', error);
      Alert.alert('Error', 'Failed to load available drivers');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDriver = (driver: DriverOption) => {
    setSelectedDriver(driver);
  };

  const handleBookRide = async () => {
    if (!selectedDriver || !user) {
      Alert.alert('Error', 'Please select a driver');
      return;
    }

    try {
      // In production, this would create a ride request with the selected driver
      Alert.alert(
        'Ride Requested!',
        `Your ride with ${selectedDriver.name} has been requested. ETA: ${selectedDriver.eta} minutes.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to request ride');
    }
  };

  const getVehicleIcon = (type: string) => {
    switch (type) {
      case 'economy':
        return '🚗';
      case 'comfort':
        return '🚙';
      case 'premium':
        return '🚘';
      default:
        return '🚗';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'economy':
        return '#22c55e';
      case 'comfort':
        return '#3b82f6';
      case 'premium':
        return '#8b5cf6';
      default:
        return '#22c55e';
    }
  };

  const renderDriver = (driver: DriverOption) => (
    <TouchableOpacity
      key={driver.id}
      style={[
        styles.driverCard,
        selectedDriver?.id === driver.id && styles.selectedDriverCard,
      ]}
      onPress={() => handleSelectDriver(driver)}
    >
      <View style={styles.driverHeader}>
        <View style={styles.driverInfo}>
          <Text style={styles.driverName}>{driver.name}</Text>
          <View style={styles.ratingContainer}>
            <Text style={styles.ratingText}>⭐ {driver.rating}</Text>
          </View>
        </View>
        <View style={styles.priceContainer}>
          <Text style={styles.priceText}>{formatPrice(driver.price)}</Text>
          {driver.surgeMultiplier > 1 && (
            <Text style={styles.surgeText}>
              +{Math.round((driver.surgeMultiplier - 1) * 100)}%
            </Text>
          )}
        </View>
      </View>

      <View style={styles.driverDetails}>
        <View style={styles.vehicleInfo}>
          <Text style={styles.vehicleIcon}>{getVehicleIcon(driver.type)}</Text>
          <Text style={styles.vehicleText}>{driver.vehicle}</Text>
          <View style={[styles.typeBadge, { backgroundColor: getTypeColor(driver.type) }]}>
            <Text style={styles.typeText}>{driver.type.toUpperCase()}</Text>
          </View>
        </View>
        
        <View style={styles.etaContainer}>
          <Text style={styles.etaText}>ETA: {driver.eta} min</Text>
        </View>
      </View>

      {selectedDriver?.id === driver.id && (
        <View style={styles.selectedIndicator}>
          <Text style={styles.selectedText}>✓ Selected</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Choose Your Driver</Text>
        <Text style={styles.subtitle}>
          {formatDistance(priceQuote.distance_km)} • {formatDuration(priceQuote.duration_min)}
        </Text>
      </View>

      <View style={styles.routeInfo}>
        <View style={styles.locationRow}>
          <View style={styles.locationDot} />
          <Text style={styles.locationText}>{fromAddress}</Text>
        </View>
        <View style={styles.locationRow}>
          <View style={[styles.locationDot, styles.destinationDot]} />
          <Text style={styles.locationText}>{toAddress}</Text>
        </View>
      </View>

      <ScrollView style={styles.driversList} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Finding nearby drivers...</Text>
          </View>
        ) : (
          drivers.map(renderDriver)
        )}
      </ScrollView>

      <View style={styles.footer}>
        {selectedDriver && (
          <View style={styles.selectedDriverInfo}>
            <Text style={styles.selectedDriverText}>
              {selectedDriver.name} • {formatPrice(selectedDriver.price)} • {selectedDriver.eta} min ETA
            </Text>
          </View>
        )}
        
        <PrimaryButton
          title={selectedDriver ? 'Book Ride' : 'Select a Driver'}
          onPress={handleBookRide}
          disabled={!selectedDriver}
          style={styles.bookButton}
        />
      </View>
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
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#888888',
  },
  routeInfo: {
    paddingHorizontal: 24,
    paddingBottom: 20,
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
    fontSize: 14,
    color: '#cccccc',
    flex: 1,
  },
  driversList: {
    flex: 1,
    paddingHorizontal: 24,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#888888',
  },
  driverCard: {
    backgroundColor: '#111111',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedDriverCard: {
    borderColor: '#22c55e',
    backgroundColor: '#0a1f0a',
  },
  driverHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 14,
    color: '#888888',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  surgeText: {
    fontSize: 12,
    color: '#f59e0b',
    marginTop: 2,
  },
  driverDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  vehicleIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  vehicleText: {
    fontSize: 14,
    color: '#cccccc',
    flex: 1,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#000000',
  },
  etaContainer: {
    alignItems: 'flex-end',
  },
  etaText: {
    fontSize: 14,
    color: '#888888',
  },
  selectedIndicator: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#22c55e',
  },
  selectedText: {
    fontSize: 14,
    color: '#22c55e',
    fontWeight: '600',
    textAlign: 'center',
  },
  footer: {
    padding: 24,
    paddingBottom: 40,
  },
  selectedDriverInfo: {
    backgroundColor: '#111111',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  selectedDriverText: {
    fontSize: 16,
    color: '#ffffff',
    textAlign: 'center',
    fontWeight: '600',
  },
  bookButton: {
    backgroundColor: '#22c55e',
  },
});

// Helper functions
const formatDistance = (distanceKm: number): string => {
  if (!distanceKm || isNaN(distanceKm) || distanceKm <= 0) {
    return '0.0 km';
  }
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)}m`;
  }
  return `${distanceKm.toFixed(1)}km`;
};

const formatDuration = (durationMin: number): string => {
  if (!durationMin || isNaN(durationMin) || durationMin <= 0) {
    return '0 min';
  }
  if (durationMin < 60) {
    return `${Math.round(durationMin)} min`;
  }
  
  const hours = Math.floor(durationMin / 60);
  const minutes = Math.round(durationMin % 60);
  
  if (minutes === 0) {
    return `${hours}h`;
  }
  
  return `${hours}h ${minutes}m`;
};
