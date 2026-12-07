import { useEffect } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import {
  getInitialNotification,
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  type RemoteMessage,
} from '@react-native-firebase/messaging';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../api/hooks/queryKeys';
import type { UserRole } from '../api/types';
import { useSession } from '../features/auth/session/SessionProvider';
import type { AnyStackParamList } from '../navigation/types';
import { pushTarget } from './pushTarget';

let requestedPermission = false;

export function usePushNotifications(role: UserRole) {
  const navigation = useNavigation<NavigationProp<AnyStackParamList>>();
  const { firebaseUserId } = useSession();
  const cache = useQueryClient();

  useEffect(() => {
    if (Platform.OS !== 'android' || !firebaseUserId) {
      return;
    }
    let active = true;
    const reportError = () => {
      if (__DEV__ && active) {
        console.warn('Firebase Messaging listener unavailable.');
      }
    };
    const refresh = () => cache.invalidateQueries({ queryKey: queryKeys.notifications.all });
    const open = (message: RemoteMessage | null) => {
      if (!active || !message) {
        return;
      }
      refresh().catch(reportError);
      const target = pushTarget(role, message.data);
      if (target.screen === 'Tabs') {
        navigation.navigate('Tabs', target.params);
      } else if (target.screen === 'Chat' || target.screen === 'BookingDetail') {
        navigation.navigate(target.screen, target.params);
      } else {
        navigation.navigate(target.screen);
      }
    };

    const messaging = getMessaging();
    const offMessage = onMessage(messaging, () => refresh().catch(reportError));
    const offOpened = onNotificationOpenedApp(messaging, open);
    getInitialNotification(messaging).then(open).catch(reportError);
    if (!requestedPermission && Number(Platform.Version) >= 33) {
      requestedPermission = true;
      PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)
        .catch(reportError);
    }

    return () => {
      active = false;
      offMessage();
      offOpened();
    };
  }, [cache, firebaseUserId, navigation, role]);
}
