import { useEffect } from 'react';
import {
  collection,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
} from '@react-native-firebase/firestore';
import { useQueryClient, type QueryFilters } from '@tanstack/react-query';
import { queryKeys } from '../api/hooks/queryKeys';
import { useSession } from '../features/auth/session/SessionProvider';
import { startPerformanceTrace } from './performance';

const PROJECTION_WINDOW = 30;

/** Firestore signals changes; REST continues to serve the full, localized models. */
export function FirestoreSync() {
  const { firebaseUserId } = useSession();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!firebaseUserId) {
      return;
    }

    let active = true;
    const unsubscribers: Array<() => void> = [];
    const refresh = async (filters: QueryFilters) => {
      // A REST request begun before the backend committed can still be in flight.
      await queryClient.cancelQueries(filters);
      if (active) {
        await queryClient.invalidateQueries(filters);
      }
    };

    const listen = (
      name: 'bookings' | 'notifications',
      timestamp: 'updatedAt' | 'createdAt',
      onChange: (initial: boolean, ids: ReadonlySet<string>) => Promise<void>,
    ) => {
      let initial = true;
      const reportError = () => {
        if (__DEV__ && active) {
          console.warn(`Firestore ${name} listener unavailable. REST remains active.`);
        }
      };
      try {
        const scoped = query(
          collection(getFirestore(), 'users', firebaseUserId, name),
          orderBy(timestamp, 'desc'),
          limit(PROJECTION_WINDOW),
        );
        unsubscribers.push(
          onSnapshot(
            scoped,
            { includeMetadataChanges: true },
            snapshot => {
              if (!active || snapshot.metadata.fromCache) {
                return;
              }
              const ids = new Set(snapshot.docChanges().map(change => change.doc.id));
              if (initial || ids.size > 0) {
                onChange(initial, ids).catch(reportError);
                initial = false;
              }
            },
            reportError,
          ),
        );
      } catch {
        reportError();
      }
    };

    listen('bookings', 'updatedAt', async (initial, ids) => {
      const stop = initial ? undefined : startPerformanceTrace('booking_projection_refresh');
      try {
        await refresh({
          queryKey: queryKeys.bookings.all,
          predicate: ({ queryKey }) =>
            initial || queryKey[1] === 'list' || ids.has(String(queryKey[2])),
        });
      } finally {
        stop?.();
      }
    });

    listen('notifications', 'createdAt', () =>
      refresh({ queryKey: queryKeys.notifications.all }),
    );

    return () => {
      active = false;
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [firebaseUserId, queryClient]);

  return null;
}
