jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(),
}));

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { SafeAreaProvider, Metrics } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import SettingsScreen from '../(tabs)/settings';
import AccountsScreen from '../settings/accounts';

const insetMetrics: Metrics = {
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
  frame: { x: 0, y: 0, width: 320, height: 680 },
};

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={insetMetrics}>
      {children}
    </SafeAreaProvider>
  );
}

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
}));

describe('Settings Screen', () => {
  it('renders all settings rows', () => {
    render(<SettingsScreen />, { wrapper: Wrapper });
    expect(screen.getByText('Posting Schedule')).toBeTruthy();
    expect(screen.getByText('Tone & Brand Voice')).toBeTruthy();
    expect(screen.getByText('Guardrails')).toBeTruthy();
    expect(screen.getByText('Connected Accounts')).toBeTruthy();
    expect(screen.getByText('Notifications')).toBeTruthy();
  });

  it('navigates to schedule screen', () => {
    render(<SettingsScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByText('Posting Schedule'));
    expect(router.push).toHaveBeenCalledWith('/settings/schedule');
  });

  it('navigates to tone screen', () => {
    render(<SettingsScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByText('Tone & Brand Voice'));
    expect(router.push).toHaveBeenCalledWith('/settings/tone');
  });

  it('navigates to guardrails screen', () => {
    render(<SettingsScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByText('Guardrails'));
    expect(router.push).toHaveBeenCalledWith('/settings/guardrails');
  });

  it('navigates to accounts screen', () => {
    render(<SettingsScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByText('Connected Accounts'));
    expect(router.push).toHaveBeenCalledWith('/settings/accounts');
  });

  it('reset & logout is present', () => {
    render(<SettingsScreen />, { wrapper: Wrapper });
    expect(screen.getByText('Reset & Log Out')).toBeTruthy();
  });
});

describe('Accounts Screen', () => {
  it('shows LinkedIn as not connected initially', () => {
    render(<AccountsScreen />, { wrapper: Wrapper });
    expect(screen.getByText('LinkedIn')).toBeTruthy();
    expect(screen.getAllByText('○ Not connected')).toHaveLength(2);
    expect(screen.getAllByText('Connect')).toHaveLength(2);
  });

  it('shows X / Twitter row', () => {
    render(<AccountsScreen />, { wrapper: Wrapper });
    expect(screen.getByText('X / Twitter')).toBeTruthy();
  });
});
