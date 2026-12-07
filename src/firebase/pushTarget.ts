import type { UserRole } from '../api/types';
import { resolveTarget } from '../navigation/roleConfig';

const UUID = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;

export function pushTarget(role: UserRole, data?: Record<string, unknown>) {
  const bookingId = data?.bookingId;
  if (typeof bookingId === 'string' && UUID.test(bookingId)) {
    const screen = data?.type === 'CHAT_MESSAGE' ? 'Chat' : 'BookingDetail';
    if (resolveTarget(role, screen)) {
      return { screen, params: { bookingId } } as const;
    }
  }
  if (data?.type === 'waitlist.offered' && resolveTarget(role, 'Waitlist')) {
    return { screen: 'Waitlist' } as const;
  }
  if (resolveTarget(role, 'Notifications')?.kind === 'stack') {
    return { screen: 'Notifications' } as const;
  }
  return { screen: 'Tabs', params: { screen: 'Notifications' } } as const;
}
