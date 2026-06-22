import { Capacitor } from "@capacitor/core";

/**
 * Helpers to detect whether the app is running inside the Capacitor native
 * shell (Android / iOS) vs. a regular browser tab. Used to swap web-only
 * components (file input, share API) for native plugins (Camera, Share).
 */
export const isNative = (): boolean => Capacitor.isNativePlatform();

export const getPlatform = (): "ios" | "android" | "web" => {
  const p = Capacitor.getPlatform();
  if (p === "ios" || p === "android") return p;
  return "web";
};

export const isIOS = (): boolean => getPlatform() === "ios";
export const isAndroid = (): boolean => getPlatform() === "android";
