import {
  getAuth,
  signInWithCustomToken,
  signOut,
} from '@react-native-firebase/auth';
import { Platform } from 'react-native';
import { ApiError } from '../src/api/errors';
import { getFirebaseToken } from '../src/api/realtime';
import { syncFirebaseSession } from '../src/firebase/session';

jest.mock('../src/api/realtime', () => ({ getFirebaseToken: jest.fn() }));

const mockGetAuth = jest.mocked(getAuth);
const mockGetToken = jest.mocked(getFirebaseToken);
const mockSignIn = jest.mocked(signInWithCustomToken);
const mockSignOut = jest.mocked(signOut);
const auth = { currentUser: null as { uid: string } | null };

describe('Firebase session', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.clearAllMocks();
    auth.currentUser = null;
    mockGetAuth.mockReturnValue(auth as ReturnType<typeof getAuth>);
    mockGetToken.mockResolvedValue({ firebaseToken: 'custom-token' });
    mockSignIn.mockImplementation(async () => {
      const user = { uid: 'student-id' };
      auth.currentUser = user;
      return { user } as Awaited<ReturnType<typeof signInWithCustomToken>>;
    });
    mockSignOut.mockImplementation(async () => {
      auth.currentUser = null;
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('exchanges a token for the OfficeHours user and clears Firebase on logout', async () => {
    await expect(syncFirebaseSession('student-id')).resolves.toBe('student-id');
    expect(mockSignIn).toHaveBeenCalledWith(auth, 'custom-token');
    await expect(syncFirebaseSession(null)).resolves.toBeNull();
    expect(auth.currentUser).toBeNull();
  });

  it('clears a persisted Firebase user if the backend has Firebase disabled', async () => {
    auth.currentUser = { uid: 'old-user' };
    mockGetToken.mockRejectedValueOnce(
      new ApiError({
        status: 503,
        error: 'REALTIME_DISABLED',
        message: 'Disabled',
      }),
    );

    await expect(syncFirebaseSession('student-id')).resolves.toBeNull();
    expect(mockSignIn).not.toHaveBeenCalled();
    expect(auth.currentUser).toBeNull();
  });

  it('discards a Firebase sign-in that finishes after logout begins', async () => {
    let nativeStarted!: () => void;
    let finishNative!: () => void;
    const started = new Promise<void>(resolve => {
      nativeStarted = resolve;
    });
    mockSignIn.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          finishNative = () => {
            const user = { uid: 'student-id' };
            auth.currentUser = user;
            resolve({ user } as Awaited<
              ReturnType<typeof signInWithCustomToken>
            >);
          };
          nativeStarted();
        }),
    );

    const signingIn = syncFirebaseSession('student-id');
    await started;
    const signingOut = syncFirebaseSession(null);
    finishNative();

    await expect(signingIn).resolves.toBeNull();
    await expect(signingOut).resolves.toBeNull();
    expect(auth.currentUser).toBeNull();
  });

  it('rejects a Firebase UID that differs from the current OfficeHours account', async () => {
    await expect(syncFirebaseSession('lecturer-id')).resolves.toBeNull();
    expect(auth.currentUser).toBeNull();
  });

  it('skips native auth on iOS while Firebase is configured for Android only', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await expect(syncFirebaseSession('student-id')).resolves.toBeNull();
    expect(mockGetAuth).not.toHaveBeenCalled();
    expect(mockGetToken).not.toHaveBeenCalled();
  });
});
