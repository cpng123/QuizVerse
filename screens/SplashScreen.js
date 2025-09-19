import React, { useEffect, useRef, useContext } from 'react';
import {
  View,
  Text,
  Image,
  StatusBar,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import { AppSettingsContext } from '../utils/AppSettingsContext';
import { Audio } from 'expo-av';

export default function SplashScreen({ navigation }) {
  // Get sound setting from context
  const { soundEnabled } = useContext(AppSettingsContext);
  const soundRef = useRef(null);

  // Animated values for logo and title
  const logoY = useRef(new Animated.Value(100)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textScale = useRef(new Animated.Value(0.8)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let soundDuration = 5000;

    const animateLogo = () => {
      // Animate logo
      Animated.parallel([
        // Bounce in effect
        Animated.sequence([
          Animated.timing(logoY, {
            toValue: -20,
            duration: 800,
            useNativeDriver: true,
            easing: Easing.out(Easing.exp),
          }),
          Animated.timing(logoY, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
            easing: Easing.bounce,
          }),
        ]),
        // Fade in logo
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ]).start();

      // Show title text with spring bounce
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.spring(textScale, {
            toValue: 1,
            friction: 4,
            tension: 40,
            useNativeDriver: true,
          }),
        ]).start();
      }, 700);
    };

    const playSound = async () => {
      try {
        const { sound } = await Audio.Sound.createAsync(
          require('../assets/sounds/intro.mp3'),
          { shouldPlay: true }
        );
        soundRef.current = sound;

        const status = await sound.getStatusAsync();
        if (status.isLoaded && status.durationMillis) {
          soundDuration = status.durationMillis;
        }
      } catch (err) {
        console.warn('Sound failed to play:', err);
      }
    };

    // Start sound first
    if (soundEnabled) {
      playSound();
    }

    // Start animation 500ms later
    setTimeout(() => {
      animateLogo();
    }, 1200);

    // Navigate to Auth screen after splash duration
    const timer = setTimeout(() => {
      navigation.replace('Auth');
    }, soundDuration);

    // Cleanup on unmount
    return () => {
      clearTimeout(timer);
      if (soundRef.current) soundRef.current.unloadAsync();
    };
  }, [logoY, logoOpacity, textOpacity, textScale, navigation, soundEnabled]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#110033" />
      {/* Animated logo */}
      <Animated.Image
        source={require('../assets/General/logo1.png')}
        style={[
          styles.logo,
          {
            opacity: logoOpacity,
            transform: [{ translateY: logoY }],
          },
        ]}
      />

      {/* Animated app name */}
      <Animated.Text
        style={[
          styles.title,
          {
            opacity: textOpacity,
            transform: [{ scale: textScale }],
          },
        ]}>
        QuizVerse
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#110033',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 20,
  },
  title: {
    fontSize: 30,
    color: '#fff',
    fontWeight: 'bold',
    marginTop: 5,
  },
});
