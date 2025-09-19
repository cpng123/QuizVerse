import React, { useState, useEffect, useCallback } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import supabase from './hooks/useSupabase';
import Login from './authentication/login';
import Register from './authentication/register';
import ForgetPass from './authentication/forgetPass';

const SESSION_STORAGE_KEY = 'user_session';

export default function AuthWrapper({ route }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [screen, setScreen] = useState('login');
  const [loading, setLoading] = useState(true);
  const navigation = useNavigation();

  // Save session to AsyncStorage
  const saveSession = useCallback(async (sessionData) => {
    try {
      if (sessionData) {
        await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
      } else {
        await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch (error) {
      console.error('Error saving session:', error);
    }
  }, []);

  // Load session from AsyncStorage
  const loadSession = useCallback(async () => {
    try {
      const storedSession = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
      return storedSession ? JSON.parse(storedSession) : null;
    } catch (error) {
      console.error('Error loading session:', error);
      return null;
    }
  }, []);

  // Fetch user profile
  const fetchProfile = useCallback(async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (!error) setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  }, []);

  // Update user profile
  const updateProfile = useCallback(async (updates) => {
    if (!session?.user?.id) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('user_id', session.user.id);
      
      if (!error) await fetchProfile(session.user.id);
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  }, [session, fetchProfile]);

  // Main authentication effect
  useEffect(() => {
    let authSubscription;
    const initializeAuth = async () => {
      try {
        setLoading(true);
        const storedSession = await loadSession();
        if (storedSession) {
          const { data: { session: currentSession }, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (currentSession?.access_token === storedSession.access_token) {
            setSession(currentSession);
            await fetchProfile(currentSession.user.id);
            navigation.replace('Main');
            return;
          }
        }
        const { data: { session: freshSession }, error } = await supabase.auth.getSession();
        if (error) throw error;
        setSession(freshSession);
        await saveSession(freshSession);

        if (freshSession) {
          await fetchProfile(freshSession.user.id);
          navigation.replace('Main');
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        setScreen('login');
      } finally {
        setLoading(false);
      }
    };
    initializeAuth();
    return () => {
      authSubscription?.unsubscribe?.();
    };
  }, [fetchProfile, navigation, loadSession, saveSession]);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session) {
          setSession(session);
          await AsyncStorage.setItem('supabaseSession', JSON.stringify(session));
          await fetchProfile(session.user.id);
          navigation.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          });
        } else {
          setSession(null);
          setProfile(null);
          setScreen('login');
          await AsyncStorage.removeItem('supabaseSession');
        }
      }
    );
    return () => {
      authListener?.unsubscribe?.();
    };
  }, [fetchProfile, navigation]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const commonProps = {
    setScreen,
    supabase,
  };

  switch (screen) {
    case 'login':
      return <Login {...commonProps} />;
    case 'register':
      return <Register {...commonProps} />;
    case 'forgetPass':
      return <ForgetPass {...commonProps} />;
    default:
      return <Login {...commonProps} />;
  }
}