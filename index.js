/**
 * @format
 */

import './src/polyfills';
import 'react-native-gesture-handler';
import { AppRegistry, Platform } from 'react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';

if (Platform.OS === 'android') {
  // The system displays notification messages. Refresh and routing run on the next app open.
  setBackgroundMessageHandler(getMessaging(), async () => {});
}
AppRegistry.registerComponent(appName, () => App);
