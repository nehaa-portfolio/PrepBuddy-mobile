import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { isNative } from "@/lib/platform";

/**
 * Thin wrapper around Capacitor Haptics that safely no-ops on the web.
 * The web build still works perfectly — touches just don't vibrate.
 */
export const hapticImpact = async (style: ImpactStyle = ImpactStyle.Medium) => {
  if (!isNative()) return;
  try {
    await Haptics.impact({ style });
  } catch {
    /* ignore */
  }
};

export const hapticSuccess = async () => {
  if (!isNative()) return;
  try {
    await Haptics.notification({ type: NotificationType.Success });
  } catch {
    /* ignore */
  }
};

export const hapticError = async () => {
  if (!isNative()) return;
  try {
    await Haptics.notification({ type: NotificationType.Error });
  } catch {
    /* ignore */
  }
};

export const hapticSelection = async () => {
  if (!isNative()) return;
  try {
    await Haptics.selectionStart();
    await Haptics.selectionChanged();
    await Haptics.selectionEnd();
  } catch {
    /* ignore */
  }
};
