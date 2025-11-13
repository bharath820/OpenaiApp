// Firebase configuration
import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyDdlb1Q2rl6wwfKJqPLkqg_6F8MQjU-f_E",
  projectId: "bharathaiapp",
  storageBucket: "bharathaiapp.firebasestorage.app",
  appId: "1:298838684605:android:ef6b6a7e70430aeabfd8d4",
};

// Initialize Firebase only if it hasn't been initialized
let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

// Initialize Firebase Auth with React Native AsyncStorage persistence
// so auth state persists between app launches on device.
let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage),
    popupRedirectResolver: undefined // This ensures we don't use web-based redirect
  });
  console.log('Firebase Auth initialized with AsyncStorage persistence');
} catch (error) {
  console.warn('Failed to initialize Auth with AsyncStorage:', error);
  // Fallback to default getAuth if initializeAuth fails for any reason
  // (e.g., running in a web environment)
  const { getAuth } = require('firebase/auth');
  auth = getAuth(app);
}

export { auth };
export default app;

