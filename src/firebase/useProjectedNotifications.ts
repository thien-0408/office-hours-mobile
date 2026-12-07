import {
  collection,
  getDocsFromServer,
  getFirestore,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type QueryDocumentSnapshot,
} from '@react-native-firebase/firestore';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { AppNotification } from '../api/domainTypes';
import { DEFAULT_PAGE_SIZE } from '../api/hooks/pagination';
import { queryKeys } from '../api/hooks/queryKeys';

type ProjectedNotification = Omit<AppNotification, 'id' | 'createdAt'> & {
  createdAt: { toDate(): Date };
};

export function useProjectedNotifications(uid: string | null, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: [...queryKeys.notifications.all, 'projected-unread', uid],
    enabled: enabled && uid !== null,
    initialPageParam: null as QueryDocumentSnapshot | null,
    retry: false,
    queryFn: async ({ pageParam }) => {
      if (!uid) {
        throw new Error('Firebase authentication is required');
      }
      const unread = query(
        collection(getFirestore(), 'users', uid, 'notifications'),
        where('read', '==', false),
        orderBy('createdAt', 'desc'),
        limit(DEFAULT_PAGE_SIZE),
      );
      const result = await getDocsFromServer(pageParam ? query(unread, startAfter(pageParam)) : unread);
      const content = result.docs.map<AppNotification>(doc => {
        const data = doc.data() as ProjectedNotification;
        return {
          id: doc.id,
          title: data.title,
          body: data.body,
          type: data.type,
          read: data.read,
          bookingId: data.bookingId ?? null,
          createdAt: data.createdAt.toDate().toISOString(),
        };
      });
      return {
        content,
        cursor: result.size === DEFAULT_PAGE_SIZE ? result.docs[result.size - 1] : undefined,
      };
    },
    getNextPageParam: lastPage => lastPage.cursor,
  });
}
