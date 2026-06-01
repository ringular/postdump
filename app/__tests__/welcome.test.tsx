import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { SafeAreaProvider, Metrics } from 'react-native-safe-area-context';
import WelcomeScreen from '../(onboarding)/welcome';
import { ThemeProvider } from '@/theme';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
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

describe('WelcomeScreen', () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  it('renders the brand name', () => {
    render(<WelcomeScreen />, { wrapper: Wrapper });
    expect(screen.getByText('PostDump')).toBeTruthy();
  });

  it('renders the tagline', () => {
    render(<WelcomeScreen />, { wrapper: Wrapper });
    expect(screen.getByText(/Capture in seconds/i)).toBeTruthy();
  });

  it('renders all four feature bullets', () => {
    render(<WelcomeScreen />, { wrapper: Wrapper });
    expect(screen.getByText('Dump ideas as voice')).toBeTruthy();
    expect(screen.getByText('AI writes your posts')).toBeTruthy();
    expect(screen.getByText('Swipe to publish')).toBeTruthy();
    expect(screen.getByText('Stay in your voice')).toBeTruthy();
  });

  it('navigates to questionnaire on Get Started tap', () => {
    render(<WelcomeScreen />, { wrapper: Wrapper });
    const button = screen.getByText('Get Started');
    fireEvent.press(button);
    expect(mockPush).toHaveBeenCalledWith('/questionnaire');
  });

  it('has an accessible header', () => {
    render(<WelcomeScreen />, { wrapper: Wrapper });
    expect(screen.getByRole('header')).toBeTruthy();
  });
});
