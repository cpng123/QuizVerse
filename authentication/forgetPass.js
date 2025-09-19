import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ImageBackground,
  ActivityIndicator,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BaseScreen from '../components/BaseScreen';

const { width } = Dimensions.get('window');

export default function ForgetPass({ setScreen, supabase }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async () => {
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://login-sable-one.vercel.app/forgetPass.html',
    });

    if (error) {
      alert('Error: ' + error.message);
    } else {
      alert('Success! Password reset link sent to your email.');
      setScreen('login');
    }
    setLoading(false);
  };

  return (
    <BaseScreen>
      <View style={styles.container}>
        <ImageBackground
          source={require('../assets/General/background1.png')}
          style={styles.topBackground}
          resizeMode="cover">
          <Text style={styles.welcomeText}>Reset Password</Text>
          <Text style={styles.subText}>We’ll help you recover access!</Text>
        </ImageBackground>

        <View style={styles.formContainer}>
          <View style={styles.titleWrapper}>
            <Text style={styles.title}>Forgot Password</Text>
            <View style={styles.titleUnderline} />
          </View>

          <Text style={styles.inputLabel}>Email</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="mail-outline" size={20} color="#888" style={styles.icon} />
            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <TouchableOpacity
            testID="reset-button"
            style={styles.sendButton}
            onPress={handleResetPassword}
            disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" testID="loading-indicator" />
            ) : (
              <Text style={styles.buttonText}>Send Reset Link</Text>
            )}
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
            <Text style={styles.bottomText}>Remember your password? </Text>
            <Text style={styles.linkText} onPress={() => setScreen('login')}>
              Back to Login
            </Text>
          </View>
        </View>
      </View>
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fefefe',
  },
  topBackground: {
    width: width,
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeText: {
    color: '#fff',
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: -50,
  },
  subText: {
    color: '#fff',
    marginTop: 5,
    fontSize: 16,
  },
  formContainer: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    marginTop: -50,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 3,
  },
  titleWrapper: {
    alignItems: 'center',
    marginBottom: 15,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0066cc',
    marginBottom: 10
  },
  titleUnderline: {
    width: 60,
    height: 4,
    backgroundColor: '#0047AB',
    borderRadius: 2,
    marginTop: 4,
  },
  inputLabel: {
    marginBottom: 6,
    marginTop: 15,
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  icon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 45,
  },
  sendButton: {
    backgroundColor: '#0066cc',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 20,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  bottomText: {
    fontSize: 13,
    color: '#444',
  },
  linkText: {
    fontSize: 13,
    color: '#0066cc',
    fontWeight: 'bold',
  },
});