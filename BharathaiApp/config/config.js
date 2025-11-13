// app/config/config.js
import Constants from "expo-constants";

export const BaseUrl = Constants.expoConfig.extra?.baseUrl || process.env.EXPO_PUBLIC_BASE_URL;

// Google OAuth client IDs
export const GOOGLE_EXPO_CLIENT_ID = process.env.EXPO_PUBLIC_EXPO_CLIENT_ID;
export const GOOGLE_ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
export const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
