import { pushTarget } from '../src/firebase/pushTarget';

const bookingId = '374b8e53-5cd1-4153-8c7a-dee8be29cb33';

test('routes chat and booking pushes to an allowed booking screen', () => {
  expect(pushTarget('STUDENT', { type: 'CHAT_MESSAGE', bookingId })).toEqual({
    screen: 'Chat', params: { bookingId },
  });
  expect(pushTarget('LECTURER', { type: 'booking.confirmed', bookingId })).toEqual({
    screen: 'BookingDetail', params: { bookingId },
  });
  expect(pushTarget('ADMIN', { type: 'CHAT_MESSAGE', bookingId })).toEqual({
    screen: 'Tabs', params: { screen: 'Notifications' },
  });
});

test('routes waitlist notifications and falls back for invalid booking IDs', () => {
  expect(pushTarget('STUDENT', { type: 'waitlist.offered' })).toEqual({ screen: 'Waitlist' });
  expect(pushTarget('LECTURER', { type: 'CHAT_MESSAGE', bookingId: '../invalid' })).toEqual({
    screen: 'Notifications',
  });
});
