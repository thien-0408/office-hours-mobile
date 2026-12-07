import { onDisconnect, onValue, ref, remove, set } from '@react-native-firebase/database';
import { createRtdbTransport } from '../src/realtime/location/rtdbTransport';

test('publishes only after server cleanup is armed, then removes the active position', async () => {
  const callbacks = new Map<string, (snapshot: { val(): unknown }) => void>();
  const off = jest.fn();
  const arm = jest.fn().mockResolvedValue(undefined);
  jest.mocked(ref).mockImplementation((_db, path) => ({ key: path } as ReturnType<typeof ref>));
  jest.mocked(onValue).mockImplementation((...args: unknown[]) => {
    callbacks.set(String((args[0] as ReturnType<typeof ref>).key), args[1] as (snapshot: { val(): unknown }) => void);
    return off;
  });
  jest.mocked(onDisconnect).mockReturnValue({
    remove: arm,
    cancel: jest.fn(),
    set: jest.fn(),
    setWithPriority: jest.fn(),
    update: jest.fn(),
  });
  jest.mocked(set).mockResolvedValue(undefined);
  jest.mocked(remove).mockResolvedValue(undefined);

  const transport = createRtdbTransport('student-1');
  const onPeers = jest.fn();
  const unsubscribe = transport.subscribe('booking-1', onPeers);
  const payload = { building: 'B11', x: 1, z: 2, acc: 5, updatedAt: Date.now() };
  transport.publish('booking-1', payload);
  expect(set).not.toHaveBeenCalled();

  callbacks.get('.info/connected')?.({ val: () => true });
  transport.publish('booking-1', payload);
  expect(arm).toHaveBeenCalledTimes(1);
  expect(set).not.toHaveBeenCalled();
  await Promise.resolve();
  expect(set).toHaveBeenCalledWith({ key: 'bookingLive/booking-1/student-1' }, payload);

  callbacks.get('bookingLive/booking-1')?.({ val: () => ({ 'lecturer-1': payload }) });
  expect(onPeers).toHaveBeenCalledWith({ 'lecturer-1': payload });
  unsubscribe();
  transport.remove('booking-1');
  expect(off).toHaveBeenCalledTimes(2);
  expect(remove).toHaveBeenCalledWith({ key: 'bookingLive/booking-1/student-1' });
  transport.publish('booking-1', payload);
  expect(set).toHaveBeenCalledTimes(1);
});
