import React, { createContext, useState, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEMES } from './themes';

export const AppSettingsContext = createContext();

// AsyncStorage keys
const THEME_KEY = 'app_theme';
const SOUND_KEY = 'app_sound_enabled';

// Global context for managing app-wide settings like theme, sound, and haptics.
export const AppSettingsProvider = ({ children }) => {
  const [themeName, setThemeName] = useState('EvergreenPeak');
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Load saved settings from AsyncStorage on first mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_KEY);
        const savedSound = await AsyncStorage.getItem(SOUND_KEY);

        if (savedTheme && THEMES[savedTheme]) {
          setThemeName(savedTheme);
        }
        if (savedSound !== null) {
          setSoundEnabled(savedSound === 'true');
        }
      } catch (error) {
        console.warn('Failed to load app settings:', error);
      }
    };

    loadSettings();
  }, []);

  // Change theme and save to AsyncStorage
  const changeTheme = async (newTheme) => {
    if (THEMES[newTheme]) {
      setThemeName(newTheme);
      await AsyncStorage.setItem(THEME_KEY, newTheme);
    }
  };

  // Persist soundEnabled toggle
  useEffect(() => {
    AsyncStorage.setItem(SOUND_KEY, String(soundEnabled));
  }, [soundEnabled]);

  // Memoize settings context value to avoid unnecessary re-renders
  const value = useMemo(
    () => ({
      theme: THEMES[themeName],
      themeName,
      changeTheme,
      hapticsEnabled,
      setHapticsEnabled,
      soundEnabled,
      setSoundEnabled,
    }),
    [themeName, hapticsEnabled, soundEnabled]
  );

  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  );
};
