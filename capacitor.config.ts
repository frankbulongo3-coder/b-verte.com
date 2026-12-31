import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bverte.app',
  appName: 'BVERTE',
  webDir: 'dist',
  backgroundColor: '#f7f9f7',
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      launchFadeOutDuration: 250,
      backgroundColor: '#075b36',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#f7f9f7',
    },
    Keyboard: {
      resize: 'body',
      style: 'LIGHT',
    },
    Browser: {
      presentationStyle: 'fullscreen',
      toolbarColor: '#075b36',
    },
  },
};

export default config;
