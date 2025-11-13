module.exports = {
  dependencies: {
    // Exclude the old react-native-google-signin package (co.apptailor.googlesignin)
    // We only want @react-native-google-signin/google-signin (com.reactnativegooglesignin)
    'react-native-google-signin': {
      platforms: {
        android: null, // disable Android platform
        ios: null, // disable iOS platform
      },
    },
  },
};

