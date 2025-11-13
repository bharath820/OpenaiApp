# Google OAuth Troubleshooting Guide

## Current Error: redirect_uri_mismatch

If you're still getting the `redirect_uri_mismatch` error, follow these steps:

### Step 1: Check Console Logs

When you run the app and try to sign in with Google, check your console/terminal logs. You should see output like this:

```
═══════════════════════════════
🌍 Environment: Expo Go
🔗 Redirect URI: https://auth.expo.io/@bharath_1/BharathaiApp
📦 Slug: BharathaiApp
👤 Username: bharath_1
...
═══════════════════════════════
```

**Important:** Copy the EXACT redirect URI shown in the logs (the line starting with `🔗 Redirect URI:`).

### Step 2: Verify in Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to **APIs & Services** > **Credentials**
3. Click on your **Web Client ID** (this is the one used for Expo Go)
4. Scroll down to **Authorized redirect URIs**
5. Check if the EXACT redirect URI from Step 1 is in the list

### Step 3: Add Missing Redirect URI

If the redirect URI is NOT in the list:

1. Click **+ ADD URI**
2. Paste the EXACT redirect URI from your console logs
3. Click **SAVE**
4. **Wait 2-5 minutes** for changes to propagate

### Common Redirect URI Formats

Based on your setup, you might see one of these:

- `https://auth.expo.io/@anonymous/BharathaiApp` (if not logged into Expo)
- `https://auth.expo.io/@bharath_1/BharathaiApp` (if logged in as bharath_1)

**Both of these should be in your Web Client ID's authorized redirect URIs!**

### Step 4: Verify Client ID Configuration

Make sure your `.env` file has the correct client IDs:

```env
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=your-android-client-id.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=your-ios-client-id.apps.googleusercontent.com
```

**Important:** For Expo Go, the **Web Client ID** is the one being used!

### Step 5: Clear Cache and Restart

1. Stop your Expo server (Ctrl+C)
2. Clear cache: `npx expo start --clear`
3. Reconnect to the app
4. Try Google sign-in again

### Step 6: Check if Username Detection Works

If the redirect URI shows `@anonymous` but you're logged into Expo:

1. Check if `Constants.expoConfig.owner` is set
2. Try logging out and back into Expo CLI: `npx expo login`
3. Restart the development server

## Still Not Working?

### Option 1: Manually Set Redirect URI

If the automatic detection isn't working, you can temporarily hardcode the redirect URI in `signup.tsx`:

```typescript
// Temporarily hardcode - replace with your actual values
const redirectUri = "https://auth.expo.io/@bharath_1/BharathaiApp";
```

Make sure this EXACT URI is in Google Cloud Console!

### Option 2: Check All Possible URIs

Add ALL possible redirect URI variations to Google Cloud Console:

```
https://auth.expo.io/@anonymous/BharathaiApp
https://auth.expo.io/@bharath_1/BharathaiApp
com.bharathaiapp://
com.bharathaiapp:/oauthredirect
```

## Debug Checklist

- [ ] Console shows the exact redirect URI being used
- [ ] That EXACT URI is in Google Cloud Console Web Client ID
- [ ] Changes were saved in Google Cloud Console
- [ ] Waited 2-5 minutes after saving
- [ ] Using Web Client ID for Expo Go (not Android/iOS client IDs)
- [ ] Cleared Expo cache and restarted server
- [ ] Checked both @anonymous and username-based URIs

## Next Steps

Once the redirect URI matches, you should see:
- Google sign-in popup opens
- You can select your Google account
- Authentication succeeds
- You're redirected back to the app

If you still see errors after this, check:
1. The Web Client ID is correct
2. OAuth consent screen is configured
3. Your app has the necessary scopes enabled












