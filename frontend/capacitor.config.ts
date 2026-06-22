import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor configuration for PrepBuddy native iOS & Android shells.
 *
 * - `webDir` points to Vite's build output (`dist`).
 * - `appId` is the unique bundle identifier used by both stores.
 * - The `server.androidScheme` is required so cookies/localStorage are
 *   persisted by Supabase auth in WebView.
 */
const config: CapacitorConfig = {
  appId: 'com.prepbuddy.app',
  appName: 'PrepBuddy',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
    // Allow Supabase OAuth/redirect URLs back to the app
    allowNavigation: [
      '*.supabase.co',
      '*.supabase.in',
      'accounts.google.com',
      '*.googleusercontent.com',
    ],
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  ios: {
    contentInset: 'always',
    limitsNavigationsToAppBoundDomains: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: '#7C3AED',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#7C3AED',
      overlaysWebView: false,
    },
    Keyboard: {
      resize: 'native',
      style: 'LIGHT',
      resizeOnFullScreen: true,
    },
    Camera: {
      permissions: {
        camera: 'PrepBuddy needs camera access so you can snap a photo of your notes for instant quiz creation.',
        photos: 'PrepBuddy needs photo library access so you can pick study material from your gallery.',
      },
    },
  },
};

export default config;
