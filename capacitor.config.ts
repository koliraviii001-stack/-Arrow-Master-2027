/**
 * Capacitor configuration for packaging Arrow Master 2027 as an
 * Android App Bundle (.aab) for Google Play Store submission.
 *
 * Official Google AdMob Android TEST App ID is configured for development:
 *   ca-app-pub-3940256099942544~3347511713
 * Replace with your production AdMob App ID inside AndroidManifest.xml,
 * capacitor.config.ts, and .env.production before building a release AAB.
 */
const config = {
  appId: 'com.arrowmaster2027.app',
  appName: 'Arrow Master 2027',
  webDir: 'dist',
  backgroundColor: '#FFFFFF',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    backgroundColor: '#FFFFFF',
  },
  plugins: {
    AdMob: {
      appId: 'ca-app-pub-3940256099942544~3347511713',
      testingDevices: [],
      initializeForTesting: true,
    },
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 1200,
      backgroundColor: '#0B2545',
      showSpinner: false,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#FFFFFF',
      overlaysWebView: false,
    },
  },
};

export default config;
