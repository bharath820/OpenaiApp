# Firebase Google Authentication Setup Instructions

## ✅ What's Been Done

1. ✅ Firebase configuration created (`config/firebase.js`)
2. ✅ Google Services files configured (Android & iOS)
3. ✅ All authentication screens updated to use Firebase Google Sign-In
4. ✅ Backend updated to handle Firebase ID tokens

## ⚠️ Important: Rebuild Required

The `@react-native-google-signin/google-signin` package requires **native code** and **cannot run in Expo Go**. You must create a development build.

## 🚀 Steps to Fix the Error

### Option 1: Create Development Build (Recommended)

1. **Install EAS CLI** (if not already installed):
   ```bash
   npm install -g eas-cli
   ```

2. **Login to Expo**:
   ```bash
   eas login
   ```

3. **Configure EAS Build** (if not already done):
   ```bash
   eas build:configure
   ```

4. **Create a development build for Android**:
   ```bash
   eas build --profile development --platform android
   ```
   
   Or for iOS:
   ```bash
   eas build --profile development --platform ios
   ```

5. **Install the development build** on your device/emulator

6. **Run the app**:
   ```bash
   npx expo start --dev-client
   ```

### Option 2: Local Development Build (Faster for Testing)

1. **Prebuild native code**:
   ```bash
   npx expo prebuild
   ```

2. **Run on Android**:
   ```bash
   npx expo run:android
   ```
   
   Or for iOS:
   ```bash
   npx expo run:ios
   ```

## 📋 Environment Variables Required

Make sure you have these in your `.env` file:

```
EXPO_PUBLIC_BASE_URL=your_backend_url
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your_web_client_id_from_firebase
```

**To get the Web Client ID:**
1. Go to Firebase Console → Project Settings → Your App
2. Copy the "Web client ID" (OAuth 2.0 Client ID)

## 🔧 Firebase Console Configuration

### Android Setup
- ✅ Package name: `com.bharathaiapp`
- ✅ SHA-1 fingerprint: `9e:98:25:cc:c9:1b:1f:dc:7e:8c:39:b6:2b:3f:42:f4:01:be:1a:49`
- ✅ `google-services.json` should be in `android/app/`

### iOS Setup
- ✅ Bundle ID: `com.bharathaiapp`
- ✅ `GoogleService-Info.plist` should be in project root

## 🐛 Troubleshooting

### Error: "RNGoogleSignin could not be found"
- **Solution**: You're running in Expo Go. Use a development build instead (see Option 1 or 2 above).

### Error: "Google Play Services not available"
- **Solution**: Make sure you're testing on a real Android device or emulator with Google Play Services installed.

### Error: "Invalid client ID"
- **Solution**: Verify your `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` is correct and matches Firebase Console.

## 📝 Testing Checklist

- [ ] Rebuilt app with development build
- [ ] Environment variables set correctly
- [ ] Google Sign-In button appears
- [ ] Google Sign-In flow works
- [ ] User data stored correctly
- [ ] Backend authentication works

## 🎯 Next Steps

After rebuilding:
1. Test Google Sign-In on both Android and iOS
2. Verify the authentication flow works end-to-end
3. Test on production APK builds








