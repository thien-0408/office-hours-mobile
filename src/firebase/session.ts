import {
  getAuth,
  signInWithCustomToken,
  signOut,
} from '@react-native-firebase/auth';
import { Platform } from 'react-native';
import { ApiError } from '../api/errors';
import { getFirebaseToken } from '../api/realtime';

let generation = 0;
let pending: Promise<string | null> = Promise.resolve(null);

/** Mirror the REST session to Firebase. Firebase failures leave REST usable. */
export function syncFirebaseSession(
  userId: string | null,
): Promise<string | null> {
  if (Platform.OS !== 'android') {
    return Promise.resolve(null);
  }

  const request = ++generation;
  // Serialize native sign-in and sign-out so a late exchange cannot win
  // against logout or an account switch.
  pending = pending
    .then(async () => {
      if (request !== generation) {
        return null;
      }
      const auth = getAuth();
      if (auth.currentUser) {
        await signOut(auth);
      }
      if (!userId || request !== generation) {
        return null;
      }

      const { firebaseToken } = await getFirebaseToken();
      if (request !== generation) {
        return null;
      }
      const { user } = await signInWithCustomToken(auth, firebaseToken);
      if (request !== generation || user.uid !== userId) {
        await signOut(auth);
        return null;
      }
      return user.uid;
    })
    .catch(error => {
      if (__DEV__ && !(error instanceof ApiError && error.status === 503)) {
        console.warn('Firebase Auth session could not be synchronized.');
      }
      return null;
    });

  return pending;
}
