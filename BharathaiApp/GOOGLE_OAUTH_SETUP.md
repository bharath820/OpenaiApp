# Google OAuth Setup Guide

This guide will help you configure Google OAuth to work with both Expo Go and production builds.

## Problem
The "redirect_uri_mismatch" error occurs when the redirect URI used in the app doesn't match the ones configured in Google Cloud Console.

## Solution
You need to add **all possible redirect URIs** to your Google OAuth credentials.

## Step-by-Step Instructions

### 1. Go to Google Cloud Console
- Visit: https://console.cloud.google.com/
- Select your project (or create a new one)

### 2. Navigate to APIs & Services > Credentials
- In the left sidebar, go to **APIs & Services** > **Credentials**
- Find your OAuth 2.0 Client IDs (you should have separate ones for Web, Android, and iOS)

### 3. Configure Web Client ID (for Expo Go)
Click on your **Web Client ID** (or create one if you don't have it):

**Add these Authorized redirect URIs:**

```
https://auth.expo.io/@anonymous/BharathaiApp
https://auth.expo.io/@bharath_1/BharathaiApp
```

**Important:** 
- The app will automatically use `@anonymous` if you're not logged into Expo, or your Expo username (like `@bharath_1`) if you are logged in
- Based on your screenshot, you already have both of these - that's perfect!
- **DO NOT add local `exp://` URLs** - these are temporary and change with your local IP address

### 4. Configure Android Client ID (for Production Android)
Click on your **Android Client ID**:

**Add these Authorized redirect URIs:**

```
com.bharathaiapp://
```

**Also verify:**
- Package name matches: `com.bharathaiapp`
- SHA-1 certificate fingerprints are added (get these from your keystore)

### 5. Configure iOS Client ID (for Production iOS)
Click on your **iOS Client ID**:

**Add these Authorized redirect URIs:**

```
com.bharathaiapp://
```

**Also verify:**
- Bundle ID matches: `com.bharathaiapp`

### 6. Get Your Client IDs
After configuring, copy these values:
- **Web Client ID** (for Expo Go)
- **Android Client ID** (for Android production)
- **iOS Client ID** (for iOS production)

### 7. Add to Your Environment Variables
Create a `.env` file in your `BharathaiApp` directory (if it doesn't exist):

```env
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=your-android-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your-ios-client-id.apps.googleusercontent.com
EXPO_PUBLIC_BASE_URL=your-backend-url
EXPO_PUBLIC_EXPO_CLIENT_ID=your-expo-client-id (optional, if you have one)
```

### 8. Verify Your Redirect URI
When you run the app, check the console logs. You should see:
```
🔗 Redirect URI: [your-redirect-uri]
```

**For Expo Go**, it should show:
- `https://auth.expo.io/@anonymous/BharathaiApp` or similar

**For Production Build**, it should show:
- `com.bharathaiapp://` or similar

Make sure this exact URI is added to your Google Cloud Console!

## Testing

### Test in Expo Go:
1. Run `npx expo start`
2. Scan QR code with Expo Go app
3. Try "Continue with Google"
4. Check console for the redirect URI being used

### Test in Production Build:
1. Build your app: `eas build --platform android` or `eas build --platform ios`
2. Install the build
3. Try "Continue with Google"
4. Check console for the redirect URI being used

## Common Issues

### Issue: Still getting redirect_uri_mismatch
**Solution:** 
- Double-check that the redirect URI in the console logs matches EXACTLY what's in Google Cloud Console
- Make sure there are no extra spaces or typos
- Wait a few minutes after saving changes in Google Cloud Console (changes can take time to propagate)

### Issue: Works in Expo Go but not in production
**Solution:**
- Make sure you added `com.bharathaiapp://` to BOTH the Web Client ID (for fallback) AND the platform-specific Client ID
- Verify your app.config.js has the correct scheme: `scheme: "com.bharathaiapp"`

### Issue: Works in production but not in Expo Go
**Solution:**
- Make sure you added the Expo proxy URL (`https://auth.expo.io/@anonymous/BharathaiApp`) to your Web Client ID
- Check if you're using a named Expo project and update the redirect URI accordingly

## Additional Resources
- [Expo AuthSession Documentation](https://docs.expo.dev/guides/authentication/#google)
- [Google OAuth Documentation](https://developers.google.com/identity/protocols/oauth2)

