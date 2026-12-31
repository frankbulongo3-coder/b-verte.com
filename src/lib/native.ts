import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';

/** True inside the Android/iOS Capacitor shell, false in a normal browser or PWA. */
export const isNativeApp = () => Capacitor.isNativePlatform();

let started = false;

/**
 * Android-only wiring: hardware back button, status-bar colours following the
 * day/night theme, and keeping the native shell in sync with the web app.
 * Safe to call on the web (it simply does nothing).
 */
export function initNativeApp() {
  if (!Capacitor.isNativePlatform() || started) return;
  started = true;

  const applyStatusBar = () => {
    const dark = document.documentElement.classList.contains('dark');
    StatusBar.setStyle({ style: dark ? Style.Light : Style.Dark }).catch(() => undefined);
    StatusBar.setBackgroundColor({ color: dark ? '#0a1610' : '#f7f9f7' }).catch(() => undefined);
  };
  applyStatusBar();
  window.addEventListener('bv-theme-change', applyStatusBar);

  // Hardware back: go back in the app when possible, otherwise close it.
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else App.exitApp();
  }).catch(() => undefined);
}
