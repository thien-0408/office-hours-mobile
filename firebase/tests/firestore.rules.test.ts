/// <reference types="node" />
import { readFileSync } from 'fs';
import { resolve } from 'path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  startAfter,
  Timestamp,
  where,
} from 'firebase/firestore';

const STUDENT = 'student-uuid';
const LECTURER = 'lecturer-uuid';
let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-officehours',
    firestore: {
      rules: readFileSync(
        resolve(__dirname, '../../../office-hours-backend/OfficeHours/firebase/firestore.rules'),
        'utf8',
      ),
    },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
});

afterAll(async () => {
  await env?.cleanup();
});

const writeBooking = (status: string, updatedAt: number) =>
  env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    for (const uid of [STUDENT, LECTURER]) {
      await setDoc(doc(db, 'users', uid, 'bookings', 'b1'), {
        status,
        updatedAt: Timestamp.fromMillis(updatedAt),
      });
    }
  });

test('both participants can read their own projection; other users cannot read or write it', async () => {
  await writeBooking('PENDING', 1000);
  for (const uid of [STUDENT, LECTURER]) {
    const db = env.authenticatedContext(uid).firestore();
    const ownBookings = collection(db, 'users', uid, 'bookings');
    await assertSucceeds(getDocs(ownBookings));
    await assertFails(setDoc(doc(ownBookings, 'b1'), { status: 'CONFIRMED' }));
  }
  const other = env.authenticatedContext('other-uuid').firestore();
  const anonymous = env.unauthenticatedContext().firestore();
  await assertFails(getDocs(collection(other, 'users', STUDENT, 'bookings')));
  await assertFails(getDocs(collection(anonymous, 'users', STUDENT, 'bookings')));
});

test('a student receives the booking status change in the same ordered subscription', async () => {
  await writeBooking('PENDING', 1000);
  const db = env.authenticatedContext(STUDENT).firestore();
  const bookings = query(
    collection(db, 'users', STUDENT, 'bookings'), orderBy('updatedAt', 'desc'), limit(30),
  );
  let unsubscribe = () => {};
  try {
    await new Promise<void>((resolveStatusChange, reject) => {
      unsubscribe = onSnapshot(bookings, snapshot => {
        const [change] = snapshot.docChanges();
        if (change?.doc.data().status === 'PENDING') {
          writeBooking('CONFIRMED', 2000).catch(reject);
        } else if (change?.type === 'modified' && change.doc.data().status === 'CONFIRMED') {
          resolveStatusChange();
        }
      }, reject);
    });
  } finally {
    unsubscribe();
  }
});

test('an owner can filter unread notifications and page with a document cursor', async () => {
  await env.withSecurityRulesDisabled(async context => {
    const notifications = collection(context.firestore(), 'users', STUDENT, 'notifications');
    for (const [id, createdAt, read] of [
      ['new-unread', 3000, false],
      ['read', 2000, true],
      ['old-unread', 1000, false],
    ] as const) {
      await setDoc(doc(notifications, id), { createdAt: Timestamp.fromMillis(createdAt), read });
    }
  });

  const db = env.authenticatedContext(STUDENT).firestore();
  const unread = query(
    collection(db, 'users', STUDENT, 'notifications'),
    where('read', '==', false),
    orderBy('createdAt', 'desc'),
  );
  const first = await getDocs(query(unread, limit(1)));
  expect(first.docs.map(item => item.id)).toEqual(['new-unread']);
  const second = await getDocs(query(unread, startAfter(first.docs[0]), limit(1)));
  expect(second.docs.map(item => item.id)).toEqual(['old-unread']);
});
