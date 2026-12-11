import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

let notificationCounter = 0;

function nextNotificationId(): number {
  notificationCounter = (notificationCounter + 1) % 1_000;
  return (
    (Math.floor(Date.now() / 1_000) * 1_000 + notificationCounter) %
    2_147_483_647
  );
}

export function notificationsSupported(): boolean {
  return (
    Capacitor.isNativePlatform() ||
    (typeof window !== 'undefined' && 'Notification' in window)
  );
}

/**
 * Pede permissão de notificação. Nunca lança: se negada ou indisponível,
 * o app segue funcionando normalmente com som + UI.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (Capacitor.isNativePlatform()) {
      const current = await LocalNotifications.checkPermissions();
      if (current.display === 'granted') return true;
      const requested = await LocalNotifications.requestPermissions();
      return requested.display === 'granted';
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false;
    }
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  } catch (error) {
    console.warn('[pomodoro] Permissão de notificação indisponível.', error);
    return false;
  }
}

/** Notificação nativa no Android/iOS via Capacitor; Notification API no desktop/web. */
export async function sendNotification(
  title: string,
  body: string,
): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      const permission = await LocalNotifications.checkPermissions();
      if (permission.display !== 'granted') {
        const requested = await LocalNotifications.requestPermissions();
        if (requested.display !== 'granted') return;
      }

      await LocalNotifications.schedule({
        notifications: [
          {
            id: nextNotificationId(),
            title,
            body,
            schedule: { at: new Date(Date.now() + 250) },
          },
        ],
      });
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return;
    }
    if (Notification.permission !== 'granted') return;

    new Notification(title, { body, silent: true });
  } catch (error) {
    // Fallback seguro: nunca deixar uma notificação quebrar o ciclo.
    console.warn('[pomodoro] Notificação não enviada.', error);
  }
}
