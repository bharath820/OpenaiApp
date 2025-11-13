import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "react-native-vector-icons/Ionicons";
import { auth } from "../config/firebase";
import { signInWithCredential, GoogleAuthProvider } from "firebase/auth";
import Constants from "expo-constants";

export default function LoginPasswordScreen() {
  const { email: navEmail } = useLocalSearchParams();
  const [email, setEmail] = useState(navEmail || "");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const router = useRouter();

  // ✅ ENV variables
  const BaseUrl = process.env.EXPO_PUBLIC_BASE_URL;
  
  // ✅ Lazy load Google Sign-In module (only in development builds, not Expo Go)
  const [googleSignInModule, setGoogleSignInModule] = useState(null);
  const [isNativeModuleAvailable, setIsNativeModuleAvailable] = useState(false);

  useEffect(() => {
    const loadGoogleSignIn = async () => {
      // Check if we're in a development build (not Expo Go)
      const isDevBuild = Constants.executionEnvironment !== "storeClient" && 
                         Constants.appOwnership !== "expo";
      
      if (isDevBuild && Platform.OS !== 'web') {
        try {
          const { GoogleSignin, statusCodes } = await import("@react-native-google-signin/google-signin");
          const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
          if (webClientId) {
            GoogleSignin.configure({
              webClientId: webClientId,
              offlineAccess: true,
              forceCodeForRefreshToken: true,
            });
          }
          setGoogleSignInModule({ GoogleSignin, statusCodes });
          setIsNativeModuleAvailable(true);
        } catch (error) {
          console.warn("Google Sign-In native module not available:", error);
          setIsNativeModuleAvailable(false);
        }
      } else {
        setIsNativeModuleAvailable(false);
      }
    };
    loadGoogleSignIn();
  }, []);

  // ------------------ EMAIL + PASSWORD LOGIN ------------------
  const handleContinue = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Error", "Email and password are required");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${BaseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();
      if (res.ok && data.token) {
        await AsyncStorage.setItem("authToken", data.token);
        await AsyncStorage.setItem("user", JSON.stringify(data.user));
        router.replace("/mainpage");
      } else if (data.message?.toLowerCase().includes("not found")) {
        const registerRes = await fetch(`${BaseUrl}/api/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            password,
            name: email.split("@")[0],
          }),
        });
        if (registerRes.ok) handleContinue();
        else Alert.alert("Registration failed", "Please try again.");
      } else {
        Alert.alert("Login failed", data.message || "Try again.");
      }
    } catch (error) {
      console.error("Login error:", error);
      Alert.alert("Error", error.message || "Network error.");
    } finally {
      setLoading(false);
    }
  };

  // ------------------ HANDLE GOOGLE LOGIN ------------------
  const handleGoogleSignIn = async () => {
    try {
      setGoogleLoading(true);
      
      // Check if native module is available
      if (!isNativeModuleAvailable || !googleSignInModule) {
        Alert.alert(
          "Development Build Required",
          "Google Sign-In requires a development build. Please rebuild the app using:\n\nnpx expo prebuild\nnpx expo run:android"
        );
        setGoogleLoading(false);
        return;
      }

      const { GoogleSignin, statusCodes } = googleSignInModule;
      
      // Check if your device supports Google Play
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      
      // Get the user's ID token
      const { idToken } = await GoogleSignin.signIn();
      
      // Create a Google credential with the token
      const googleCredential = GoogleAuthProvider.credential(idToken);
      
      // Sign-in the user with the credential
      const userCredential = await signInWithCredential(auth, googleCredential);
      const user = userCredential.user;
      
      if (!user?.email) {
        throw new Error("No user email found");
      }

      // Get the Firebase ID token
      const firebaseIdToken = await user.getIdToken();
      
      // Prepare user data
      const userData = {
        email: user.email,
        name: user.displayName || user.email.split("@")[0],
        picture: user.photoURL || null,
      };

      // Store user data locally
      await AsyncStorage.setItem("user", JSON.stringify(userData));

      // Send Firebase ID token to backend for verification and JWT generation
      const backendRes = await fetch(`${BaseUrl}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken: firebaseIdToken, // Send Firebase ID token instead of access token
          email: userData.email,
          name: userData.name,
          picture: userData.picture,
        }),
      });

      const data = await backendRes.json();
      if (backendRes.ok && data.token) {
        await AsyncStorage.setItem("authToken", data.token);
        await AsyncStorage.setItem("user", JSON.stringify(data.user || userData));
        Alert.alert("Success", `Welcome ${userData.name || "User"}! 👋`);
        router.replace("/mainpage");
      } else {
        Alert.alert("Login failed", data.message || "Backend error");
      }
    } catch (error) {
      console.error("Google Sign-In Error:", error);
      
      if (googleSignInModule && error.code === googleSignInModule.statusCodes.SIGN_IN_CANCELLED) {
        console.log("User cancelled Google Sign-In");
      } else if (googleSignInModule && error.code === googleSignInModule.statusCodes.IN_PROGRESS) {
        console.log("Google Sign-In already in progress");
      } else if (googleSignInModule && error.code === googleSignInModule.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert("Error", "Google Play Services not available. Please update Google Play Services.");
      } else {
        Alert.alert("Error", error.message || "Failed to sign in with Google");
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#fff" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.container}>
        <Text style={styles.heading}>Login</Text>

        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          style={styles.input}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <View style={styles.inputRow}>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry={!showPass}
            style={styles.passInput}
          />
          <TouchableOpacity onPress={() => setShowPass(!showPass)}>
            <Icon
              name={showPass ? "eye-off-outline" : "eye-outline"}
              size={22}
              color="#888"
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.continueBtn, (!password || loading) && styles.disabledBtn]}
          disabled={!password || loading}
          onPress={handleContinue}
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.continueText}>Continue</Text>
          )}
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.line} />
          <Text style={styles.orText}>OR</Text>
          <View style={styles.line} />
        </View>

        <TouchableOpacity
          style={[styles.googleBtn, googleLoading && styles.disabledBtn]}
          onPress={handleGoogleSignIn}
          disabled={googleLoading}
        >
          {googleLoading ? (
            <ActivityIndicator size="small" color="#232327" style={{ marginRight: 10 }} />
          ) : (
            <Icon name="logo-google" size={22} color="#232327" style={{ marginRight: 10 }} />
          )}
          <Text style={styles.googleText}>
            {googleLoading ? "Signing in..." : "Continue with Google"}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  heading: { fontSize: 24, fontWeight: "bold", marginBottom: 20 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 10, padding: 12, marginBottom: 15, width: "100%" },
  inputRow: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#ddd", borderRadius: 10, paddingHorizontal: 10, marginBottom: 15, width: "100%" },
  passInput: { flex: 1, padding: 10 },
  continueBtn: { backgroundColor: "#f1f1f2", borderRadius: 25, paddingVertical: 15, alignItems: "center", marginBottom: 10, width: "100%" },
  continueText: { color: "#000", fontWeight: "bold", fontSize: 16 },
  disabledBtn: { opacity: 0.6 },
  divider: { marginVertical: 20, flexDirection: "row", alignItems: "center" },
  line: { flex: 1, height: 1, backgroundColor: "#ddd" },
  orText: { marginHorizontal: 10, color: "#888" },
  googleBtn: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#ddd", borderRadius: 25, paddingVertical: 15, justifyContent: "center", width: "100%" },
  googleText: { fontSize: 16, fontWeight: "500", color: "#232327" },
});
