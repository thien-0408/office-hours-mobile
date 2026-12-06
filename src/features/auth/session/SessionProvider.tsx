import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { login, logout } from '../../../api/auth';
import { onSessionExpired } from '../../../api/client';
import { loadTokens } from '../../../api/tokenStore';
import type { UserProfile, UserRole } from '../../../api/types';
import { me } from '../../../api/users';
import { syncFirebaseSession } from '../../../firebase/session';

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

export type Session = {
  status: SessionStatus;
  user: UserProfile | null;
  role: UserRole | null;
  /** Firebase UID after this OfficeHours session has been authenticated. */
  firebaseUserId: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Re-read /users/me (e.g. after updateMe). */
  reloadUser: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

// TODO(fcm): after sign-in/restore, request notification permission and subscribe to
// the user's FCM topics; unsubscribe in signOut. Not implemented yet.

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [firebaseUserId, setFirebaseUserId] = useState<string | null>(null);
  const mounted = useRef(true);

  const clearLocal = useCallback(() => {
    if (!mounted.current) {
      return;
    }
    setUser(null);
    setFirebaseUserId(null);
    setStatus('signedOut');
    queryClient.clear();
  }, [queryClient]);

  // Restore on start.
  useEffect(() => {
    mounted.current = true;
    (async () => {
      const tokens = await loadTokens();
      if (!tokens) {
        clearLocal();
        return;
      }
      try {
        const profile = await me();
        if (mounted.current) {
          setUser(profile);
          setStatus('signedIn');
        }
      } catch {
        // 401: the client already cleared tokens (refresh failed). Network error:
        // tokens are kept, the user lands on sign-in and the next start restores.
        clearLocal();
      }
    })();
    return () => {
      mounted.current = false;
    };
  }, [clearLocal]);

  // Refresh failed somewhere in the app.
  useEffect(() => onSessionExpired(clearLocal), [clearLocal]);

  const userId = user?.id ?? null;
  useEffect(() => {
    if (status === 'loading') {
      return;
    }
    let active = true;
    syncFirebaseSession(userId).then(uid => {
      if (active) {
        setFirebaseUserId(uid);
      }
    });
    return () => {
      active = false;
    };
  }, [status, userId]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      await login(email, password); // stores tokens; ApiError/NetworkError propagate to the form
      const profile = await me();
      queryClient.clear();
      setUser(profile);
      setStatus('signedIn');
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    setFirebaseUserId(null);
    const firebaseSignOut = syncFirebaseSession(null);
    try {
      await logout(); // clears tokens even if the request fails
    } catch {
      // ignore: signing out locally is what matters
    }
    clearLocal();
    await firebaseSignOut;
  }, [clearLocal]);

  const reloadUser = useCallback(async () => {
    setUser(await me());
  }, []);

  const value = useMemo<Session>(
    () => ({
      status,
      user,
      role: user?.role ?? null,
      firebaseUserId:
        status === 'signedIn' && firebaseUserId === userId
          ? firebaseUserId
          : null,
      signIn,
      signOut,
      reloadUser,
    }),
    [status, user, userId, firebaseUserId, signIn, signOut, reloadUser],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): Session {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used inside <SessionProvider>');
  }
  return ctx;
}
