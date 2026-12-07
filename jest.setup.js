/* eslint-env jest */
require('react-native-gesture-handler/jestSetup');

// Reanimated 4.7.1: JSReanimated (used under Jest) throws in
// setCSSEventHandler during module init, so no-op that one call.
jest.mock('react-native-reanimated/src/css/native/proxy', () => ({
  ...jest.requireActual('react-native-reanimated/src/css/native/proxy'),
  setCSSEventHandler: jest.fn(),
}));
jest.mock('react-native-reanimated', () =>
  require('react-native-reanimated/mock'),
);
jest.mock('react-native-worklets', () =>
  require('react-native-worklets/lib/module/mock'),
);

jest.mock('expo-font', () => ({
  loadAsync: jest.fn(() => Promise.resolve()),
  isLoaded: jest.fn(() => true),
}));
jest.mock('expo-blur', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    BlurView: props => React.createElement(View, props),
    BlurTargetView: props => React.createElement(View, props),
  };
});
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: {
    Success: 'success',
    Warning: 'warning',
    Error: 'error',
  },
}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({ currentUser: null })),
  signInWithCustomToken: jest.fn(),
  signOut: jest.fn(),
}));
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(),
  getDocsFromServer: jest.fn(),
  collection: jest.fn(),
  limit: jest.fn(),
  onSnapshot: jest.fn(() => jest.fn()),
  orderBy: jest.fn(),
  query: jest.fn(),
  startAfter: jest.fn(),
  where: jest.fn(),
}));
jest.mock('@react-native-firebase/database', () => ({
  getDatabase: jest.fn(),
  onDisconnect: jest.fn(),
  onValue: jest.fn(() => jest.fn()),
  ref: jest.fn(),
  remove: jest.fn(),
  set: jest.fn(),
}));
jest.mock('@react-native-firebase/perf', () => ({
  getPerformance: jest.fn(),
  trace: jest.fn(() => ({ start: jest.fn(), stop: jest.fn() })),
}));
jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(),
  getInitialNotification: jest.fn(async () => null),
  onMessage: jest.fn(() => jest.fn()),
  onNotificationOpenedApp: jest.fn(() => jest.fn()),
  setBackgroundMessageHandler: jest.fn(),
}));
jest.mock('expo-linear-gradient', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { LinearGradient: props => React.createElement(View, props) };
});

// expo-image pulls expo-modules-core (native modules); render a plain View.
jest.mock('expo-image', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { Image: props => React.createElement(View, props) };
});

// ---- MO-01 native modules ----
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(() =>
    Promise.resolve({ granted: true, canAskAgain: true, status: 'granted' }),
  ),
  getForegroundPermissionsAsync: jest.fn(() =>
    Promise.resolve({ granted: true, canAskAgain: true, status: 'granted' }),
  ),
  getCurrentPositionAsync: jest.fn(() =>
    Promise.resolve({
      coords: { latitude: 0, longitude: 0, accuracy: 5, altitude: 0 },
      timestamp: 0,
    }),
  ),
  watchPositionAsync: jest.fn(() => Promise.resolve({ remove: jest.fn() })),
  Accuracy: { Balanced: 3, High: 4, Highest: 5 },
}));
jest.mock('expo-sensors', () => ({
  Barometer: {
    isAvailableAsync: jest.fn(() => Promise.resolve(true)),
    setUpdateInterval: jest.fn(),
    addListener: jest.fn(() => ({ remove: jest.fn() })),
  },
}));
// Native PdfBox extractor: the real one needs Android. Tests feed text items through the mock.
jest.mock('./modules/pdf-text', () => ({
  extractTextItems: jest.fn(() => Promise.resolve({ pages: [] })),
}));
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(() =>
    Promise.resolve({ canceled: true, assets: null }),
  ),
}));
// expo-gl: GLView renders a plain View; onContextCreate is never called.
jest.mock('expo-gl', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    GLView: props => React.createElement(View, props),
    ExpoWebGLRenderingContext: class {},
  };
});
jest.mock('expo-asset', () => ({
  Asset: {
    fromModule: jest.fn(() => ({
      downloadAsync: jest.fn(() => Promise.resolve()),
      localUri: 'file:///mock',
      uri: 'file:///mock',
    })),
    loadAsync: jest.fn(() => Promise.resolve([])),
  },
}));
jest.mock('expo-file-system', () => ({
  readAsStringAsync: jest.fn(() => Promise.resolve('')),
  writeAsStringAsync: jest.fn(() => Promise.resolve()),
  cacheDirectory: 'file:///cache/',
  EncodingType: { UTF8: 'utf8', Base64: 'base64' },
}));

jest.mock('./src/firebase/ai', () => ({
  getGeminiModel: () => {
    throw new Error('Configure the Gemini mock before invoking an AI feature.');
  },
}));
