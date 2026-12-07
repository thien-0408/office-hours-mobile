import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { collection, limit, onSnapshot, orderBy } from '@react-native-firebase/firestore';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { queryKeys } from '../src/api/hooks/queryKeys';
import { FirestoreSync } from '../src/firebase/FirestoreSync';

let mockFirebaseUid: string | null;
jest.mock('../src/features/auth/session/SessionProvider', () => ({
  useSession: () => ({ firebaseUserId: mockFirebaseUid }),
}));

type ProjectionSnapshot = {
  metadata: { fromCache: boolean };
  docChanges: () => Array<{ doc: { id: string } }>;
};

function snapshot(fromCache: boolean, ...ids: string[]): ProjectionSnapshot {
  return { metadata: { fromCache }, docChanges: () => ids.map(id => ({ doc: { id } })) };
}

test('refreshes relevant REST queries and stops listening when switching accounts', async () => {
  mockFirebaseUid = 'student-1';
  const client = new QueryClient();
  const bookings = queryKeys.bookings.list();
  const changedBooking = queryKeys.bookings.detail('changed');
  const changedTimeline = queryKeys.bookings.timeline('changed');
  const anotherBooking = queryKeys.bookings.detail('other');
  const notifications = queryKeys.notifications.list();
  const keys = [bookings, changedBooking, changedTimeline, anotherBooking, notifications];
  const seedCache = () => keys.forEach(key => client.setQueryData(key, {}));
  const invalidated = (key: readonly unknown[]) => client.getQueryState(key)?.isInvalidated;
  seedCache();

  const unsubscribe = jest.fn();
  const callbacks: Array<(value: ProjectionSnapshot) => void> = [];
  const listen = jest.mocked(onSnapshot);
  listen.mockImplementation((...args: unknown[]) => {
    callbacks.push(args[2] as (value: ProjectionSnapshot) => void);
    return unsubscribe;
  });

  const view = (
    <QueryClientProvider client={client}>
      <FirestoreSync />
    </QueryClientProvider>
  );
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(view);
  });
  expect(collection).toHaveBeenCalledWith(undefined, 'users', 'student-1', 'bookings');
  expect(orderBy).toHaveBeenCalledWith('updatedAt', 'desc');
  expect(limit).toHaveBeenCalledWith(30);

  const [emitBooking, emitNotification] = callbacks;
  await act(async () => emitBooking(snapshot(true, 'changed')));
  expect(invalidated(bookings)).toBe(false);

  await act(async () => emitBooking(snapshot(false)));
  expect(invalidated(bookings)).toBe(true);
  expect(invalidated(anotherBooking)).toBe(true);
  seedCache();

  await act(async () => emitBooking(snapshot(false, 'changed')));
  expect(invalidated(bookings)).toBe(true);
  expect(invalidated(changedBooking)).toBe(true);
  expect(invalidated(changedTimeline)).toBe(true);
  expect(invalidated(anotherBooking)).toBe(false);
  expect(invalidated(notifications)).toBe(false);

  await act(async () => emitNotification(snapshot(false, 'new')));
  expect(invalidated(notifications)).toBe(true);
  seedCache();

  mockFirebaseUid = 'student-2';
  await act(async () => {
    renderer.update(React.cloneElement(view, {}, <FirestoreSync />));
  });
  expect(unsubscribe).toHaveBeenCalledTimes(2);
  expect(collection).toHaveBeenCalledWith(undefined, 'users', 'student-2', 'bookings');
  await act(async () => emitBooking(snapshot(false, 'changed')));
  expect(invalidated(bookings)).toBe(false);

  await act(async () => renderer.unmount());
  listen.mockReset();
  client.clear();
});
