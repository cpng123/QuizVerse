import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ImageBackground,
  ActivityIndicator,
  Dimensions,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import BaseScreen from "../components/BaseScreen";

const { width } = Dimensions.get("window");

export default function Login({ setScreen, supabase }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (error) {
      alert("Login Error: " + error.message);
    } else {
      setScreen("home");
    }
  };

  return (
    <BaseScreen>
      <View style={styles.container}>
        {/* Top Background */}
        <ImageBackground
          source={require("../assets/General/background1.png")}
          style={styles.topBackground}
          resizeMode="cover"
        >
          <Text style={styles.welcomeText} testID="welcome-text">
            Welcome back
          </Text>
          <Text style={styles.subText}>Let's pick up where you left off!</Text>
        </ImageBackground>

        {/* White Card */}
        <View style={styles.formContainer}>
          <View style={styles.titleWrapper}>
            <Text style={styles.signInTitle}>Sign In Now</Text>
            <View style={styles.titleUnderline} />
          </View>

          {/* Email Field */}
          <Text style={styles.inputLabel}>Email</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="mail-outline"
              size={20}
              color="#888"
              style={styles.icon}
            />
            <TextInput
              testID="email-input"
              placeholder="Enter your email"
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* Password Field */}
          <Text style={styles.inputLabel}>Password</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color="#888"
              style={styles.icon}
            />
            <TextInput
              testID="password-input"
              placeholder="Enter your password"
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity
              testID="password-toggle"
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons
                name={showPassword ? "eye" : "eye-off"}
                size={20}
                color="#888"
                style={{ marginLeft: 8 }}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.rowBetween}>
            <View />
            <TouchableOpacity
              onPress={() => setScreen("forgetPass")}
              testID="forgot-password-link"
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>

          {/* Spacer */}
          <View style={{ flex: 1 }} />

          {/* Sign In Button */}
          <TouchableOpacity
            testID="signin-button"
            style={styles.signInButton}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" testID="loading-indicator" />
            ) : (
              <Text style={styles.buttonText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <View style={{ flexDirection: "row", justifyContent: "center" }}>
            <Text style={styles.bottomText}>Don't have an account? </Text>
            <Text
              style={styles.linkText}
              onPress={() => setScreen("register")}
              testID="register-link"
            >
              Sign up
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
    backgroundColor: "#fefefe",
  },
  topBackground: {
    width: width,
    height: 160,
    justifyContent: "center",
    alignItems: "center",
  },
  welcomeText: {
    color: "#fff",
    fontSize: 30,
    fontWeight: "bold",
    marginTop: -50,
  },
  subText: {
    color: "#fff",
    marginTop: 5,
    fontSize: 16,
  },
  formContainer: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingVertical: 15,
    marginTop: -50,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 3,
  },
  titleWrapper: {
    alignItems: "center",
    marginBottom: 10,
  },
  titleUnderline: {
    width: 60,
    height: 4,
    backgroundColor: "#0047AB",
    borderRadius: 2,
    marginTop: 4,
  },
  signInTitle: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#0066cc",
    textAlign: "center",
  },
  inputLabel: {
    marginBottom: 6,
    marginTop: 10,
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderColor: "#ccc",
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
  rowBetween: {
    flexDirection: "row",
    marginBottom: 10,
  },
  forgotText: {
    fontSize: 14,
    color: "#0066cc",
    fontWeight: "600",
    paddingTop: 5,
  },
  signInButton: {
    backgroundColor: "#0066cc",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  bottomText: {
    textAlign: "center",
    fontSize: 13,
    color: "#444",
  },
  linkText: {
    color: "#0066cc",
    fontWeight: "bold",
  },
});
