import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Linking,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "react-native-vector-icons/Ionicons";
import { auth } from "../config/firebase";
import { signInWithCredential, GoogleAuthProvider } from "firebase/auth";
import { BaseUrl } from "../config/config";
import Constants from "expo-constants";
import { Platform } from "react-native";

export default function Signup() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [disableContinue, setDisableContinue] = useState(true);
  const [googleLoading, setGoogleLoading] = useState(false);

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

  // ------------------ EMAIL HANDLERS ------------------
  const onEmailChange = (text) => {
    setEmail(text);
    setDisableContinue(text.trim().length === 0);
  };

  const handleContinue = () => {
    if (!disableContinue) {
      router.push({ pathname: "/password", params: { email } });
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      console.log("🚀 Starting Google Sign-In...");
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
        Alert.alert("Success", `Welcome ${userData.name || "User"}!`);
        router.replace("/mainpage"); // ✅ Navigate after successful login
      } else {
        Alert.alert("Login failed", data.message || "Could not verify account.");
      }
    } catch (error) {
      console.error("❌ Google Sign-In Error:", error);
      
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
    <View style={styles.container}>
      <TouchableOpacity style={styles.backWrapper} onPress={() => router.back()}>
        <Icon name="arrow-back" size={28} color="#151515" />
      </TouchableOpacity>

      <View style={styles.logoContainer}>
        <Icon name="school-outline" size={60} color="#18181b" />
      </View>

      <Text style={styles.heading}>Log in or sign up</Text>
      <Text style={styles.subhead}>
        Sign in to access your account securely or continue with Google.
      </Text>

      <TextInput
        value={email}
        onChangeText={onEmailChange}
        placeholder="Enter your email"
        placeholderTextColor="#98989E"
        style={styles.emailInput}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TouchableOpacity
        style={[styles.continueBtn, disableContinue && styles.disabledBtn]}
        disabled={disableContinue}
        onPress={handleContinue}
      >
        <Text
          style={[styles.continueText, disableContinue && styles.continueTextDisabled]}
        >
          Continue
        </Text>
      </TouchableOpacity>

      <View style={styles.orRow}>
        <View style={styles.orLine} />
        <Text style={styles.orText}>OR</Text>
        <View style={styles.orLine} />
      </View>

      <TouchableOpacity
        style={styles.socialBtn}
        disabled={googleLoading}
        onPress={handleGoogleSignIn}
      >
        {googleLoading ? (
          <ActivityIndicator size="small" color="#222" style={{ marginRight: 12 }} />
        ) : (
          <Icon name="logo-google" size={22} color="#222" style={{ marginRight: 10 }} />
        )}
        <Text style={styles.socialText}>
          {googleLoading ? "Signing in..." : "Continue with Google"}
        </Text>
      </TouchableOpacity>

      

      <View style={styles.footerLinks}>
        <TouchableOpacity onPress={() => Linking.openURL("https://your-terms-url.com")}>
          <Text style={styles.footerLink}>Terms of Use</Text>
        </TouchableOpacity>
        <Text style={styles.footerSep}> · </Text>
        <TouchableOpacity onPress={() => Linking.openURL("https://your-privacy-url.com")}>
          <Text style={styles.footerLink}>Privacy Policy</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ------------------ STYLES ------------------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", paddingHorizontal: 28, justifyContent: "center" },
  backWrapper: { position: "absolute", left: 12, top: 32, zIndex: 2 },
  logoContainer: { alignItems: "center", marginBottom: 30, marginTop: 60 },
  heading: { fontSize: 26, fontWeight: "bold", color: "#1a1a1a", textAlign: "center", marginBottom: 12 },
  subhead: { color: "#454545", fontSize: 16, textAlign: "center", marginBottom: 28, lineHeight: 22 },
  emailInput: {
    backgroundColor: "#f8f8f8",
    borderColor: "#e1e1e6",
    borderWidth: 1,
    borderRadius: 8,
    fontSize: 17,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: "#18181b",
    marginBottom: 16,
  },
  continueBtn: { backgroundColor: "#ececec", borderRadius: 30, paddingVertical: 15, alignItems: "center", marginBottom: 18 },
  disabledBtn: { backgroundColor: "#eeeeee" },
  continueText: { color: "#000", fontWeight: "600", fontSize: 17 },
  continueTextDisabled: { color: "#b7b7b7" },
  orRow: { flexDirection: "row", alignItems: "center", marginBottom: 18 },
  orLine: { flex: 1, height: 1, backgroundColor: "#e4e4e7" },
  orText: { color: "#aaa", fontWeight: "600", marginHorizontal: 9, fontSize: 14 },
  socialBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderWidth: 1.6,
    borderColor: "#e1e1e6",
    borderRadius: 30,
    paddingVertical: 15,
    marginBottom: 14,
  },
  socialText: { color: "#232327", fontWeight: "500", fontSize: 17 },
  footerLinks: { flexDirection: "row", justifyContent: "center", position: "absolute", bottom: 22, left: 0, right: 0 },
  footerLink: { color: "#232327", fontSize: 14, textDecorationLine: "underline" },
  footerSep: { color: "#adaeb1", fontSize: 14 },
});
