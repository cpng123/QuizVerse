import { useState, useEffect } from 'react';
import * as Location from 'expo-location';

// Custom hook to fetch and manage the user's current country name based on GPS
export default function useLocation() {
  const [locationName, setLocationName] = useState('Unknown');
  const [loading, setLoading] = useState(false);

  // Function to manually trigger location fetching
  const refreshLocation = async () => {
    setLoading(true); // Start loading indicator
    try {
      // Request foreground location permissions
      const { status } = await Location.requestForegroundPermissionsAsync();
      // If denied, show error message and exit
      if (status !== 'granted') {
        setLocationName('Permission Denied');
        return;
      }

      // Get the current GPS coordinates
      const location = await Location.getCurrentPositionAsync({});
      // Reverse geocode to convert coordinates into human-readable address
      const [place] = await Location.reverseGeocodeAsync(location.coords);

      // If a valid country is found, update state
      if (place && place.country) {
        setLocationName(place.country);
      }
    } catch (error) {
      console.warn('Failed to fetch location:', error);
      setLocationName('Location Error');
    } finally {
      setTimeout(() => setLoading(false), 700);
    }
  };

  // Automatically fetch location once on first render
  useEffect(() => {
    refreshLocation();
  }, []);

  return { locationName, setLocationName, loading, refreshLocation };
}
