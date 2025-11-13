# Setting up Google Authentication

## 1. Configure Firebase Project

1. Go to Firebase Console > Your Project > Authentication > Sign-in method
2. Enable Google Sign-In
3. Add authorized domains for your project

## 2. Configure Google OAuth 2.0 Client IDs

1. Go to Google Cloud Console > APIs & Services > Credentials
2. Create OAuth 2.0 Client IDs for each platform:

   - Web Client (for Expo Go and web):
     - Authorized JavaScript origins: 
       - https://auth.expo.io
     - Authorized redirect URIs:
       - https://auth.expo.io/@your-expo-username/BharathaiApp
   
   - Android Client:
     - Package name: com.bharathaiapp
     - SHA-1: Your debug/release certificate fingerprint
   
   - iOS Client (if needed):
     - Bundle ID: com.bharathaiapp

## 3. Update Environment Variables

Create/update `.env` file with:

```env
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=your-android-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your-ios-client-id.apps.googleusercontent.com
```

## 4. Update app.json

Make sure your app.json has:

```json
{
  "expo": {
    "scheme": "bharathaiapp",
    "android": {
      "package": "com.bharathaiapp",
      "googleServicesFile": "./android/app/google-services.json"
    },
    "ios": {
      "bundleIdentifier": "com.bharathaiapp",
      "googleServicesFile": "./GoogleService-Info.plist"
    }
  }
}
```

## 5. Testing

- For Expo Go:
  - Run `npx expo start`
  - Sign in should work through web-based auth flow
  
- For Standalone APK:
  - Run `eas build -p android --profile preview`
  - Sign in should work through native Google Sign-In

## Troubleshooting

1. If sign-in fails in Expo Go:
   - Check web client ID is properly configured
   - Verify https://auth.expo.io is added as authorized domain
   
2. If sign-in fails in standalone app:
   - Check android client ID is properly configured
   - Verify SHA-1 fingerprint matches your keystore
   - Confirm google-services.json is up to date