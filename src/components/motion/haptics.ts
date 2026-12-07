import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';

const preferenceKey = 'officehours.haptic-feedback';
const listeners = new Set<() => void>();
let enabled: boolean | null = null;
let pendingWrite = Promise.resolve();

function updatePreference(value: boolean) {
  enabled = value;
  listeners.forEach(listener => listener());
}

export async function loadHapticPreference() {
  let stored: string | null = null;
  try {
    stored = await SecureStore.getItemAsync(preferenceKey);
  } catch {
    // Keep the default if local storage is unavailable.
  }
  if (enabled === null) {
    updatePreference(stored !== 'off');
  }
}

export function setHapticPreference(value: boolean): Promise<void> {
  updatePreference(value);
  // Preserve the latest choice if the switch is tapped again while storage is busy.
  const write = pendingWrite.then(() =>
    SecureStore.setItemAsync(preferenceKey, value ? 'on' : 'off'),
  );
  pendingWrite = write.catch(() => {});
  return write;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const getPreference = () => enabled;

export function useHapticPreference() {
  return useSyncExternalStore(subscribe, getPreference, getPreference);
}

// Never let a missing vibrator, a denied permission or a test mock break a tap.
function fire(run: () => unknown) {
  if (enabled !== true) {
    return;
  }
  try {
    Promise.resolve(run()).catch(() => {});
  } catch {
    // ignore
  }
}

/**
 * The app's few haptic moments. Kept rare on purpose: a tick when a choice
 * changes, a light tap on card press, one buzz when something important
 * succeeds or fails.
 */
export const haptic = {
  /** A choice changed: segment, tab, picker row, toggle. */
  selection: () => fire(() => Haptics.selectionAsync()),
  /** Finger down on a card. */
  light: () => fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Booking sent, check-in done. */
  success: () =>
    fire(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    ),
  /** A destructive action confirmed (cancel, decline, delete). */
  warning: () =>
    fire(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
    ),
  error: () =>
    fire(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
