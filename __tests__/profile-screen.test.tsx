/**
 * @format
 */

import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProfileScreen } from '../src/features/profile/screens/ProfileScreen';
import { SettingsScreen } from '../src/features/profile/screens/SettingsScreen';

const mockSignOut = jest.fn(() => Promise.resolve());

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
  useIsFocused: () => true,
}));

jest.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: {
      id: 'u1',
      email: 'sv@eiu.edu.vn',
      fullName: 'Phạm Ngọc Mai',
      role: 'STUDENT',
      department: null,
    },
    isLoading: false,
    isError: false,
    error: null,
    refetch: jest.fn(),
  }),
  useMutation: () => ({ mutate: jest.fn(), isPending: false }),
  useQueryClient: () => ({ setQueryData: jest.fn() }),
}));

jest.mock('../src/features/auth/session', () => ({
  useSession: () => ({ reloadUser: jest.fn() }),
}));

jest.mock('../src/navigation/devSession', () => ({
  useAppSession: () => ({ role: 'STUDENT', signOut: mockSignOut }),
}));

jest.mock('../src/components/motion', () => {
  const { View } = require('react-native');
  return {
    BlurTarget: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
    Loadable: ({
      loading,
      skeleton,
      children,
    }: {
      loading: boolean;
      skeleton: React.ReactNode;
      children: React.ReactNode;
    }) => <View>{loading ? skeleton : children}</View>,
    Skeleton: () => null,
    Sheet: ({
      visible,
      children,
    }: {
      visible: boolean;
      children: React.ReactNode;
    }) => (visible ? <View>{children}</View> : null),
    useGlass: () => ({ quality: 'auto', setQuality: jest.fn() }),
    useTabBarSpace: () => 0,
  };
});

describe.each([
  ['profile', ProfileScreen],
  ['settings', SettingsScreen],
] as const)('%s sign-out row', (screen, Screen) => {
  it('keeps the session on cancel and signs out only on confirmation', async () => {
    mockSignOut.mockClear();
    let r!: ReactTestRenderer.ReactTestRenderer;
    await act(() => {
      r = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 360, height: 800 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}
        >
          <Screen />
        </SafeAreaProvider>,
      );
    });

    const press = (testID: string) =>
      r.root
        .find(n => n.props.testID === testID && !!n.props.onPress)
        .props.onPress();

    await act(() => {
      press(`${screen}-sign-out`);
    });
    expect(mockSignOut).not.toHaveBeenCalled();

    await act(() => {
      press('sign-out-cancel');
    });
    expect(mockSignOut).not.toHaveBeenCalled();
    expect(r.root.findAllByProps({ testID: 'sign-out-confirm' })).toHaveLength(0);

    await act(() => {
      press(`${screen}-sign-out`);
    });
    await act(async () => {
      await press('sign-out-confirm');
    });
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(r.root.findAllByProps({ testID: 'sign-out-confirm' })).toHaveLength(0);
  });
});
