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

export default function Register({ setScreen, supabase }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleRegister = async () => {
    setLoading(true);
    if (password !== confirmPassword) {
      alert('Passwords do not match');
      setLoading(false);
      return;
    }
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp(
      {
        email,
        password,
        options: {
          emailRedirectTo: 'https://login-sable-one.vercel.app/verify.html',
        },
      }
    );

    if (signUpError) {
      alert('Registration Error: ' + signUpError.message);
    } else {
      const user = signUpData?.user;
      if (user) {
        const { error: insertError } = await supabase.from('profiles').insert({
          user_id: user.id,
          username,
          full_name: fullName,
        });

        if (insertError) {
          alert('Profile Creation Error: ' + insertError.message);
          setLoading(false);
          return;
        }

        alert('Success! Check your email for confirmation.');
        setScreen('login');
      }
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
          <Text style={styles.welcomeText}>Join QuizVerse</Text>
          <Text style={styles.subText}>
            Start your learning adventure today!
          </Text>
        </ImageBackground>

        <View style={styles.formContainer}>
          <View style={styles.titleWrapper}>
            <Text style={styles.signInTitle}>Register Now</Text>
            <View style={styles.titleUnderline} />
          </View>

          <Text style={styles.inputLabel}>Full Name</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="people-outline"
              size={20}
              color="#888"
              style={styles.icon}
            />
            <TextInput
              placeholder="Enter your full name"
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
            />
          </View>
          <Text style={styles.inputLabel}>Username</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="person-outline"
              size={20}
              color="#888"
              style={styles.icon}
            />
            <TextInput
              placeholder="Choose a username"
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
          </View>

          <Text style={styles.inputLabel}>Email</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="mail-outline"
              size={20}
              color="#888"
              style={styles.icon}
            />
            <TextInput
              placeholder="Enter your email"
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <Text style={styles.inputLabel}>Password</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color="#888"
              style={styles.icon}
            />
            <TextInput
              placeholder="Enter your password"
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? 'eye' : 'eye-off'}
                size={20}
                color="#888"
                style={{ marginLeft: 8 }}
              />
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>Confirm Password</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color="#888"
              style={styles.icon}
            />
            <TextInput
              placeholder="Re-enter your password"
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? 'eye' : 'eye-off'}
                size={20}
                color="#888"
                style={{ marginLeft: 8 }}
              />
            </TouchableOpacity>
          </View>

          <View style={{ flex: 1 }} />

          <TouchableOpacity
            testID="register-button"
            style={styles.signInButton}
            onPress={handleRegister}
            disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" testID="loading-indicator" />
            ) : (
              <Text style={styles.buttonText}>Register</Text>
            )}
          </TouchableOpacity>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
            }}>
            <Text style={styles.bottomText}>Already have an account? </Text>
            <Text style={styles.linkText} onPress={() => setScreen('login')}>
              Login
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
    marginBottom: 10,
  },
  titleUnderline: {
    width: 60,
    height: 4,
    backgroundColor: '#0047AB',
    borderRadius: 2,
    marginTop: 4,
  },
  signInTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#0066cc',
    textAlign: 'center',
  },
  inputLabel: {
    marginBottom: 5,
    marginTop: 5,
    fontSize: 15,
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
    marginBottom: 5,
  },
  icon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 45,
  },
  signInButton: {
    backgroundColor: '#0066cc',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  bottomText: {
    textAlign: 'center',
    fontSize: 13,
    color: '#444',
  },
  linkText: {
    color: '#0066cc',
    fontWeight: 'bold',
  },
});