import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { getCurrentLocation, LocationCoords } from '../lib/location';

// Temporarily disable MapView for Expo Go compatibility
// import MapView, { Marker, Region } from 'react-native-maps';

interface MapPickerProps {
  center?: LocationCoords | null;
  onLocationSelect: (location: LocationCoords) => void;
  onClose: () => void;
  title: string;
}

export const MapPicker: React.FC<MapPickerProps> = ({
  center,
  onLocationSelect,
  onClose,
  title,
}) => {
  const [selectedLocation, setSelectedLocation] = useState<LocationCoords | null>(center);
  
  // Temporarily disable MapView for Expo Go compatibility
  // const [mapRegion, setMapRegion] = useState<Region>({
  //   latitude: center?.latitude || 37.7749,
  //   longitude: center?.longitude || -122.4194,
  //   latitudeDelta: 0.01,
  //   longitudeDelta: 0.01,
  // });
  // const mapRef = useRef<MapView>(null);

  const handleMapPress = (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    const location: LocationCoords = {
      latitude,
      longitude,
    };
    
    setSelectedLocation(location);
    
    // Move map to selected location
    setMapRegion({
      latitude,
      longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
  };

  const handleCurrentLocation = async () => {
    try {
      const location = await getCurrentLocation();
      if (location) {
        setSelectedLocation(location);
        setMapRegion({
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      } else {
        Alert.alert('Error', 'Unable to get current location');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to get current location');
    }
  };

  const handleConfirm = () => {
    if (selectedLocation) {
      onLocationSelect(selectedLocation);
      onClose();
    } else {
      Alert.alert('Error', 'Please select a location on the map');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{title}</Text>
        <TouchableOpacity style={styles.currentLocationButton} onPress={handleCurrentLocation}>
          <Text style={styles.currentLocationText}>📍</Text>
        </TouchableOpacity>
      </View>

              <View style={styles.mapContainer}>
                <View style={styles.mapPlaceholder}>
                  <Text style={styles.placeholderText}>🗺️ Map View</Text>
                  <Text style={styles.placeholderSubtext}>
                    Map integration temporarily disabled for Expo Go compatibility
                  </Text>
                  <Text style={styles.placeholderSubtext}>
                    Selected: {selectedLocation ? 
                      `${selectedLocation.latitude.toFixed(4)}, ${selectedLocation.longitude.toFixed(4)}` : 
                      'None'
                    }
                  </Text>
                </View>
              </View>

      <View style={styles.footer}>
        <Text style={styles.instructionText}>
          Tap on the map to select a location
        </Text>
        
        <TouchableOpacity
          style={[
            styles.confirmButton,
            !selectedLocation && styles.confirmButtonDisabled,
          ]}
          onPress={handleConfirm}
          disabled={!selectedLocation}
        >
          <Text style={[
            styles.confirmButtonText,
            !selectedLocation && styles.confirmButtonTextDisabled,
          ]}>
            Select Location
          </Text>
        </TouchableOpacity>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#000000',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#222222',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#ffffff',
    fontWeight: '600',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    flex: 1,
    textAlign: 'center',
  },
  currentLocationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#222222',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentLocationText: {
    fontSize: 18,
  },
  mapContainer: {
    flex: 1,
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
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
  marker: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#ffffff',
    borderWidth: 3,
    borderColor: '#22c55e',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  markerInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22c55e',
  },
  footer: {
    padding: 20,
    backgroundColor: '#000000',
  },
  instructionText: {
    fontSize: 14,
    color: '#888888',
    textAlign: 'center',
    marginBottom: 16,
  },
  confirmButton: {
    backgroundColor: '#22c55e',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#333333',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  confirmButtonTextDisabled: {
    color: '#666666',
  },
});
