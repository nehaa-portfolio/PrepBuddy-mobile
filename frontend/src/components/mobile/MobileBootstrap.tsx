import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { App as CapApp } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { SplashScreen } from "@capacitor/splash-screen";
import { Keyboard } from "@capacitor/keyboard";
import { isAndroid, isNative } from "@/lib/platform";

/**
 * One-shot mount that wires up Capacitor native behaviour:
 *  - Hides the splash screen once React has mounted.
 *  - Styles the status bar to match PrepBuddy's violet brand.
 *  - Maps Android hardware back-button → React Router history.back()
 *  - Adds CSS classes so we can target native vs. web in stylesheets.
 *
 * Does nothing on the web — safe to render in every environment.
 */
export function MobileBootstrap() {
  const nav = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isNative()) return;

    document.body.classList.add("is-native");
    document.body.classList.add(isAndroid() ? "is-android" : "is-ios");

    (async () => {
      try {
        await StatusBar.setStyle({ style: Style.Light });
        if (isAndroid()) {
          await StatusBar.setBackgroundColor({ color: "#7C3AED" });
          await StatusBar.setOverlaysWebView({ overlay: false });
        }
      } catch {
        /* status bar not available */
      }
      try {
        await SplashScreen.hide({ fadeOutDuration: 250 });
      } catch {
        /* ignore */
      }
    })();

    // Keyboard: add a class to <body> while open so we can pad content
    const showSub = Keyboard.addListener("keyboardWillShow", () => {
      document.body.classList.add("keyboard-open");
    });
    const hideSub = Keyboard.addListener("keyboardWillHide", () => {
      document.body.classList.remove("keyboard-open");
    });

    // Android hardware back button → use React Router history.
    const backSub = CapApp.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack && window.location.pathname !== "/") {
        nav(-1);
      } else {
        // At root → confirm exit by calling minimizeApp (Android only).
        CapApp.exitApp();
      }
    });

    return () => {
      showSub.then((s) => s.remove());
      hideSub.then((s) => s.remove());
      backSub.then((s) => s.remove());
    };
  }, []);

  // Scroll to top on route change for a native-feeling page transition.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  return null;
}
