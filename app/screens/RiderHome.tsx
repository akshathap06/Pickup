import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { BottomSheetModal, BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { useAuth } from '../state/useAuth';
import { useRide } from '../state/useRide';
import { getCurrentLocation, LocationCoords } from '../lib/location';
// Temporarily disable Map for Expo Go compatibility
// import { Map } from '../components/Map';
import { PrimaryButton } from '../components/PrimaryButton';
import { RideCard } from '../components/RideCard';
import { MapPicker } from '../components/MapPicker';
import { formatPrice, formatDistance, formatDuration } from '../lib/pricing';

interface PriceQuote {
  distance_km: number;
  duration_min: number;
  est_price_cents: number;
}

interface RiderHomeProps {
  navigation: any;
}

export const RiderHome: React.FC<RiderHomeProps> = ({ navigation }) => {
  const [fromAddress, setFromAddress] = useState('');
  const [toAddress, setToAddress] = useState('');
  const [fromLocation, setFromLocation] = useState<LocationCoords | null>(null);
  const [toLocation, setToLocation] = useState<LocationCoords | null>(null);
  const [priceQuote, setPriceQuote] = useState<PriceQuote | null>(null);
  const [showPriceSheet, setShowPriceSheet] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [mapPickerType, setMapPickerType] = useState<'from' | 'to'>('to');
  
  const { user, profile } = useAuth();
  const { 
    currentRide, 
    loading, 
    error, 
    getPriceQuote, 
    createRide, 
    subscribeToCurrentRide,
    cancelRide 
  } = useRide();

  const bottomSheetModalRef = React.useRef<BottomSheetModal>(null);

  useEffect(() => {
    // Get current location on mount
    getCurrentLocation().then(location => {
      if (location) {
        console.log('Got current location:', location);
        setFromLocation(location);
        setFromAddress('Current location');
      } else {
        // Fallback to San Francisco if location is not available
        const fallbackLocation = { latitude: 37.7749, longitude: -122.4194 };
        console.log('Using fallback location:', fallbackLocation);
        setFromLocation(fallbackLocation);
        setFromAddress('San Francisco, CA');
      }
      
      // Set a default destination for demo purposes
      const defaultDestination = { latitude: 37.7680, longitude: -122.3879 };
      console.log('Setting default destination:', defaultDestination);
      setToLocation(defaultDestination);
      setToAddress('Chase Center');
    });
  }, []);

  useEffect(() => {
    // Subscribe to current ride updates
    if (currentRide) {
      const unsubscribe = subscribeToCurrentRide(currentRide.id);
      return unsubscribe;
    }
  }, [currentRide, subscribeToCurrentRide]);

  // Auto-calculate price when both locations are set
  useEffect(() => {
    if (fromLocation && toLocation && fromAddress && toAddress && 
        fromLocation.latitude && fromLocation.longitude &&
        toLocation.latitude && toLocation.longitude &&
        !isNaN(fromLocation.latitude) && !isNaN(fromLocation.longitude) &&
        !isNaN(toLocation.latitude) && !isNaN(toLocation.longitude) &&
        fromLocation.latitude >= -90 && fromLocation.latitude <= 90 &&
        fromLocation.longitude >= -180 && fromLocation.longitude <= 180 &&
        toLocation.latitude >= -90 && toLocation.latitude <= 90 &&
        toLocation.longitude >= -180 && toLocation.longitude <= 180) {
      
      // Add a small delay to ensure locations are properly set
      const timer = setTimeout(() => {
        console.log('Auto-calculating price with valid coordinates:', {
          from: fromLocation,
          to: toLocation,
          fromAddress,
          toAddress
        });
        handleGetPrice();
      }, 1500);
      
      return () => clearTimeout(timer);
    }
  }, [fromLocation, toLocation, fromAddress, toAddress]);

  const handleGetPrice = async () => {
    console.log('handleGetPrice called with:', {
      fromLocation,
      toLocation,
      fromAddress,
      toAddress
    });

    if (!fromLocation || !toLocation) {
      Alert.alert('Error', 'Please select both pickup and destination locations');
      return;
    }

    // Validate coordinates more thoroughly
    if (!fromLocation.latitude || !fromLocation.longitude || 
        !toLocation.latitude || !toLocation.longitude ||
        isNaN(fromLocation.latitude) || isNaN(fromLocation.longitude) ||
        isNaN(toLocation.latitude) || isNaN(toLocation.longitude)) {
      console.error('Invalid coordinates:', { fromLocation, toLocation });
      Alert.alert('Error', 'Invalid location coordinates. Please select locations again.');
      return;
    }

    // Ensure coordinates are within valid ranges
    if (fromLocation.latitude < -90 || fromLocation.latitude > 90 ||
        fromLocation.longitude < -180 || fromLocation.longitude > 180 ||
        toLocation.latitude < -90 || toLocation.latitude > 90 ||
        toLocation.longitude < -180 || toLocation.longitude > 180) {
      console.error('Coordinates out of range:', { fromLocation, toLocation });
      Alert.alert('Error', 'Coordinates are out of valid range.');
      return;
    }

    console.log('Getting price quote for valid coordinates:', {
      from: fromLocation,
      to: toLocation
    });

    try {
      // Convert coordinates to the format expected by getPriceQuote
      const origin = { lat: fromLocation.latitude, lng: fromLocation.longitude };
      const destination = { lat: toLocation.latitude, lng: toLocation.longitude };
      
      console.log('Converting coordinates for getPriceQuote:', {
        fromLocation,
        toLocation,
        origin,
        destination
      });
      
      const { data, error } = await getPriceQuote(origin, destination);
      
      if (error) {
        console.error('Price quote error:', error);
        Alert.alert('Error', error);
        return;
      }

      if (data) {
        console.log('Price quote received:', data);
        
        // Validate the price quote data
        if (!data.distance_km || !data.duration_min || !data.est_price_cents ||
            isNaN(data.distance_km) || isNaN(data.duration_min) || isNaN(data.est_price_cents)) {
          console.error('Invalid price quote data:', data);
          Alert.alert('Error', 'Unable to calculate price. Please try different locations.');
          return;
        }

        setPriceQuote(data);
        setShowPriceSheet(true);
        bottomSheetModalRef.current?.present();
      } else {
        Alert.alert('Error', 'No price data received');
      }
    } catch (error) {
      console.error('Exception in handleGetPrice:', error);
      Alert.alert('Error', 'Failed to calculate price. Please try again.');
    }
  };

  const handleRequestRide = async () => {
    if (!user || !fromLocation || !toLocation || !priceQuote) {
      Alert.alert('Error', 'Missing required information');
      return;
    }

    // Navigate to driver selection screen
    navigation.navigate('DriverSelection', {
      fromLocation,
      toLocation,
      fromAddress,
      toAddress,
      priceQuote,
    });

    // Close the price sheet
    setShowPriceSheet(false);
    bottomSheetModalRef.current?.dismiss();
  };

  const handleCancelRide = async () => {
    if (currentRide) {
      await cancelRide(currentRide.id);
    }
  };

  // Enhanced geocoding with better coordinate handling
  const handleAddressSelect = (type: 'from' | 'to', address: string) => {
    console.log('Handling address select:', { type, address });
    
    if (type === 'from') {
      setFromAddress(address);
      // Only set coordinates if they're not already set
      if (!fromLocation || isNaN(fromLocation.latitude) || isNaN(fromLocation.longitude)) {
        // Default to San Francisco downtown
        const fallbackLocation = { latitude: 37.7749, longitude: -122.4194 };
        console.log('Setting fallback from location:', fallbackLocation);
        setFromLocation(fallbackLocation);
      }
    } else {
      setToAddress(address);
      // Different destination coordinates to ensure distance calculation works
      let newLocation;
      if (address.toLowerCase().includes('chase')) {
        // Chase Center coordinates
        newLocation = { latitude: 37.7680, longitude: -122.3879 };
      } else if (address.toLowerCase().includes('airport')) {
        // SFO coordinates
        newLocation = { latitude: 37.6213, longitude: -122.3790 };
      } else if (address.toLowerCase().includes('downtown')) {
        // Downtown SF
        newLocation = { latitude: 37.7849, longitude: -122.4094 };
      } else {
        // Default destination - different enough from origin
        newLocation = { latitude: 37.7849, longitude: -122.4094 };
      }
      console.log('Setting destination location:', newLocation);
      setToLocation(newLocation);
    }
  };

  const handleMapPickerOpen = (type: 'from' | 'to') => {
    setMapPickerType(type);
    setShowMapPicker(true);
  };

  const handleMapPickerSelect = (location: LocationCoords) => {
    if (mapPickerType === 'from') {
      setFromLocation(location);
      setFromAddress('Selected location');
    } else {
      setToLocation(location);
      setToAddress('Selected location');
    }
  };

  const snapPoints = React.useMemo(() => ['50%'], []);

  return (
    <BottomSheetModalProvider>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Where to?</Text>
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.inputRow}>
            <View style={styles.locationDot} />
            <TextInput
              style={styles.addressInput}
              value={fromAddress}
              onChangeText={(text) => {
                setFromAddress(text);
                handleAddressSelect('from', text);
              }}
              placeholder="Where from?"
              placeholderTextColor="#666666"
            />
            <TouchableOpacity 
              style={styles.mapButton}
              onPress={() => handleMapPickerOpen('from')}
            >
              <Text style={styles.mapButtonText}>🗺️</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.inputRow}>
            <View style={styles.destinationDot} />
            <TextInput
              style={styles.addressInput}
              value={toAddress}
              onChangeText={(text) => {
                setToAddress(text);
                handleAddressSelect('to', text);
              }}
              placeholder="Where to?"
              placeholderTextColor="#666666"
            />
            <TouchableOpacity 
              style={styles.mapButton}
              onPress={() => handleMapPickerOpen('to')}
            >
              <Text style={styles.mapButtonText}>🗺️</Text>
            </TouchableOpacity>
          </View>

          <PrimaryButton
            title="Get Price"
            onPress={handleGetPrice}
            loading={loading}
            disabled={!fromLocation || !toLocation}
            style={styles.priceButton}
          />
        </View>

        <View style={styles.mapContainer}>
          <View style={styles.mapPlaceholder}>
            <Text style={styles.placeholderText}>🗺️ Map View</Text>
            <Text style={styles.placeholderSubtext}>
              Map integration temporarily disabled for Expo Go compatibility
            </Text>
            {fromLocation && (
              <Text style={styles.placeholderSubtext}>
                From: {fromLocation.latitude.toFixed(4)}, {fromLocation.longitude.toFixed(4)}
              </Text>
            )}
            {toLocation && (
              <Text style={styles.placeholderSubtext}>
                To: {toLocation.latitude.toFixed(4)}, {toLocation.longitude.toFixed(4)}
              </Text>
            )}
          </View>
        </View>

        {currentRide && (
          <View style={styles.currentRideContainer}>
            <RideCard
              ride={currentRide}
              userRole="rider"
              showActions={true}
              onUpdateStatus={cancelRide}
            />
          </View>
        )}

        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <BottomSheetModal
          ref={bottomSheetModalRef}
          index={0}
          snapPoints={snapPoints}
          backgroundStyle={styles.bottomSheetBackground}
          handleIndicatorStyle={styles.bottomSheetIndicator}
        >
          <View style={styles.priceSheetContent}>
            <Text style={styles.priceSheetTitle}>Trip Details</Text>
            
            {priceQuote && (
              <>
                <View style={styles.priceInfo}>
                  <Text style={styles.priceText}>
                    {formatPrice(priceQuote.est_price_cents)}
                  </Text>
                  <Text style={styles.priceSubtext}>Estimated price</Text>
                </View>

                <View style={styles.tripDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Distance</Text>
                    <Text style={styles.detailValue}>
                      {formatDistance(priceQuote.distance_km)}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Duration</Text>
                    <Text style={styles.detailValue}>
                      {formatDuration(priceQuote.duration_min)}
                    </Text>
                  </View>
                </View>

                <PrimaryButton
                  title="Request Ride"
                  onPress={handleRequestRide}
                  loading={loading}
                  style={styles.requestButton}
                />
              </>
            )}
          </View>
        </BottomSheetModal>
      </View>

      {showMapPicker && (
        <MapPicker
          center={mapPickerType === 'from' ? fromLocation : toLocation}
          onLocationSelect={handleMapPickerSelect}
          onClose={() => setShowMapPicker(false)}
          title={mapPickerType === 'from' ? 'Select Pickup Location' : 'Select Destination'}
        />
      )}
    </BottomSheetModalProvider>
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
  searchContainer: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111111',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
  },
  locationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ffffff',
    marginRight: 12,
  },
  destinationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22c55e',
    marginRight: 12,
  },
  addressInput: {
    flex: 1,
    fontSize: 16,
    color: '#ffffff',
  },
  mapButton: {
    padding: 8,
    marginLeft: 8,
  },
  mapButtonText: {
    fontSize: 18,
  },
  priceButton: {
    marginTop: 8,
  },
  mapContainer: {
    flex: 1,
    marginHorizontal: 24,
    borderRadius: 16,
    overflow: 'hidden',
  },
  mapPlaceholder: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  placeholderText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  placeholderSubtext: {
    color: '#888888',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 5,
  },
  currentRideContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  errorContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    textAlign: 'center',
  },
  bottomSheetBackground: {
    backgroundColor: '#000000',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  bottomSheetIndicator: {
    backgroundColor: '#222222',
  },
  priceSheetContent: {
    padding: 24,
  },
  priceSheetTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 24,
    textAlign: 'center',
  },
  priceInfo: {
    alignItems: 'center',
    marginBottom: 24,
  },
  priceText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  priceSubtext: {
    fontSize: 16,
    color: '#888888',
  },
  tripDetails: {
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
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
  requestButton: {
    width: '100%',
  },
});
