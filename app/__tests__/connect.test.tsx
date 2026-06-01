import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { SafeAreaProvider, Metrics } from 'react-native-safe-area-context';
import ConnectAccountsScreen from '../(onboarding)/connect';
import { ThemeProvider } from '@/theme';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

let mockStore = {
  connectedAccounts: { linkedin: false, x: false },
  setConnectedAccount: jest.fn((platform: 'linkedin' | 'x', connected: boolean) => {
    mockStore.connectedAccounts = { ...mockStore.connectedAccounts, [platform]: connected };
  }),
};

jest.mock('@/store', () => ({
  useAppStore: (selector: any) => {
    if (selector) return selector(mockStore);
    return mockStore;
  },
}));

const initialMetrics: Metrics = {
  frame: { x: 0, y: 0, width: 375, height: 812 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <ThemeProvider>{children}</ThemeProvider>
    </SafeAreaProvider>
  );
}

describe('ConnectAccountsScreen', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockStore = {
      connectedAccounts: { linkedin: false, x: false },
      setConnectedAccount: jest.fn((platform: 'linkedin' | 'x', connected: boolean) => {
        mockStore.connectedAccounts = { ...mockStore.connectedAccounts, [platform]: connected };
      }),
    };
  });

  it('renders header and platform cards', () => {
    render(<ConnectAccountsScreen />, { wrapper: Wrapper });
    expect(screen.getByText('Connect your accounts')).toBeTruthy();
    expect(screen.getByText('LinkedIn')).toBeTruthy();
    expect(screen.getByText('X / Twitter')).toBeTruthy();
  });

  it('disables Continue when no accounts are connected', () => {
    render(<ConnectAccountsScreen />, { wrapper: Wrapper });
    const btn = screen.getByText('Continue');
    fireEvent.press(btn);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('enables Continue after LinkedIn is connected', () => {
    const { rerender } = render(<ConnectAccountsScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByLabelText('LinkedIn connection status: not connected'));

    // Simulate store update + re-render (mock is not reactive)
    mockStore.connectedAccounts.linkedin = true;
    rerender(<ConnectAccountsScreen />);

    fireEvent.press(screen.getByText('Continue'));
    expect(mockPush).toHaveBeenCalledWith('/analysis');
  });

  it('enables Continue after X is connected', () => {
    const { rerender } = render(<ConnectAccountsScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByLabelText('X / Twitter connection status: not connected'));

    mockStore.connectedAccounts.x = true;
    rerender(<ConnectAccountsScreen />);

    fireEvent.press(screen.getByText('Continue'));
    expect(mockPush).toHaveBeenCalledWith('/analysis');
  });
});
