import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import {
  haptic,
  loadHapticPreference,
  setHapticPreference,
} from '../src/components/motion/haptics';

test('restores the saved setting and applies it to selections, impacts, and notifications', async () => {
  jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce('off');
  await loadHapticPreference();

  haptic.selection();
  haptic.light();
  haptic.success();
  expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
  expect(Haptics.notificationAsync).not.toHaveBeenCalled();

  const saving = setHapticPreference(true);
  haptic.selection();
  haptic.light();
  haptic.success();
  expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
  await saving;
  expect(SecureStore.setItemAsync).toHaveBeenLastCalledWith('officehours.haptic-feedback', 'on');

  const turningOff = setHapticPreference(false);
  haptic.selection();
  expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  await turningOff;
  expect(SecureStore.setItemAsync).toHaveBeenLastCalledWith('officehours.haptic-feedback', 'off');
});
