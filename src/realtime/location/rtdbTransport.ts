import {
  getDatabase,
  onDisconnect,
  onValue,
  ref,
  remove,
  set,
} from '@react-native-firebase/database';
import type { LiveLocationPayload, LiveLocationTransport, PeerLocations } from './types';
import { startPerformanceTrace } from '../../firebase/performance';

/** One transport instance per active booking subscription. */
export function createRtdbTransport(uid: string): LiveLocationTransport {
  const db = getDatabase();
  let active = false;
  let connected = false;
  let armed = false;
  let wrote = false;
  let generation = 0;
  let pending: LiveLocationPayload | undefined;
  const ownRef = (bookingId: string) => ref(db, `bookingLive/${bookingId}/${uid}`);
  const reportError = () => {
    if (__DEV__) {
      console.warn('Realtime Database location operation failed.');
    }
  };
  const flush = (bookingId: string) => {
    if (active && connected && armed && pending) {
      const payload = pending;
      pending = undefined;
      wrote = true;
      const stop = startPerformanceTrace('presence_publish');
      set(ownRef(bookingId), payload).catch(reportError).finally(() => stop?.());
    }
  };

  return {
    publish(bookingId, payload) {
      if (active && connected) {
        pending = payload;
        flush(bookingId);
      }
    },
    subscribe(bookingId, onPeers) {
      active = true;
      let stopPeers: (() => void) | undefined;
      const stopConnection = onValue(ref(db, '.info/connected'), snapshot => {
        const version = ++generation;
        connected = snapshot.val() === true;
        stopPeers?.();
        stopPeers = undefined;
        armed = false;
        pending = undefined;
        if (!active || !connected) {
          onPeers({});
          return;
        }
        stopPeers = onValue(
          ref(db, `bookingLive/${bookingId}`),
          room => {
            if (active && version === generation) {
              onPeers((room.val() as PeerLocations | null) ?? {});
            }
          },
          () => {
            if (active && version === generation) {
              onPeers({});
              reportError();
            }
          },
        );
        // Register server cleanup before exposing a position on this connection.
        onDisconnect(ownRef(bookingId)).remove().then(() => {
          if (active && version === generation) {
            armed = true;
            flush(bookingId);
          }
        }).catch(reportError);
      }, reportError);
      return () => {
        active = false;
        ++generation;
        pending = undefined;
        stopConnection();
        stopPeers?.();
      };
    },
    remove(bookingId) {
      if (wrote) {
        wrote = false;
        // Leave the server's disconnect removal in place until the connection ends.
        remove(ownRef(bookingId)).catch(reportError);
      }
    },
  };
}
