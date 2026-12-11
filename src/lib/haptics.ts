import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export type HapticKind = 'light' | 'success';

/** Feedback tátil apenas no Android/iOS; no desktop não faz nada. */
export async function tapFeedback(kind: HapticKind = 'light'): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (kind === 'success') {
      await Haptics.notification({ type: NotificationType.Success });
    } else {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
  } catch {
    // Haptics é opcional por dispositivo.
  }
}
