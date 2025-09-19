import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Animated,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'gestureHintShown';

export default function SwipeHintOverlay() {
  const [showHint, setShowHint] = useState(false);
  const translateX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    (async () => {
      const hasShown = await AsyncStorage.getItem(STORAGE_KEY);
      if (!hasShown) {
        setShowHint(true);
        await AsyncStorage.setItem(STORAGE_KEY, 'true');
      }
    })();
  }, []);

  useEffect(() => {
    if (showHint) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(translateX, {
            toValue: 80,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(translateX, {
            toValue: -80,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(translateX, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [showHint, translateX]);

  if (!showHint) return null;

  return (
    <TouchableWithoutFeedback onPress={() => setShowHint(false)}>
      <View testID="overlay" style={styles.overlay}>
        <View style={styles.dimmedBackground} />
        <Animated.Image
          source={require('../assets/General/swipe.png')}
          style={[styles.image, { transform: [{ translateX }] }]}
          resizeMode="contain"
        />
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  dimmedBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  image: {
    width: 140,
    height: 140,
    borderRadius: 20,
  },
});