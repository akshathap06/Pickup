import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { LocationCoords } from '../lib/location';

interface MapProps {
  center?: LocationCoords;
  markers?: Array<{
    id: string;
    coordinate: LocationCoords;
    title?: string;
    description?: string;
  }>;
  onRegionChange?: (region: Region) => void;
  onPress?: (coordinate: LocationCoords) => void;
  style?: any;
}

export const Map: React.FC<MapProps> = ({
  center,
  markers = [],
  onRegionChange,
  onPress,
  style,
}) => {
  const mapRef = useRef<MapView>(null);
  const [region, setRegion] = useState<Region>({
    latitude: center?.latitude || 37.7749,
    longitude: center?.longitude || -122.4194,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });

  useEffect(() => {
    if (center && mapRef.current) {
      const newRegion = {
        latitude: center.latitude,
        longitude: center.longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      };
      setRegion(newRegion);
      mapRef.current.animateToRegion(newRegion, 1000);
    }
  }, [center]);

  const handleRegionChange = (newRegion: Region) => {
    setRegion(newRegion);
    onRegionChange?.(newRegion);
  };

  const handlePress = (event: any) => {
    const coordinate = event.nativeEvent.coordinate;
    onPress?.(coordinate);
  };

  return (
    <View style={[styles.container, style]}>
      <MapView
        ref={mapRef}
        style={styles.map}
        region={region}
        onRegionChange={handleRegionChange}
        onPress={handlePress}
        mapType="standard"
        showsUserLocation={true}
        showsMyLocationButton={true}
        followsUserLocation={false}
        toolbarEnabled={false}
      >
        {markers.map((marker) => (
          <Marker
            key={marker.id}
            coordinate={marker.coordinate}
            title={marker.title}
            description={marker.description}
          />
        ))}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
});
