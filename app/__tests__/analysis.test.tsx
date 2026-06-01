import React from 'react';
import { render, screen, act } from '@testing-library/react-native';
import { SafeAreaProvider, Metrics } from 'react-native-safe-area-context';
import ProfileAnalysisScreen from '../(onboarding)/analysis';
import { ThemeProvider } from '@/theme';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

let mockCompleteOnboarding = jest.fn();

jest.mock('@/store', () => ({
  useAppStore: (selector: any) => {
    const state = { completeOnboarding: mockCompleteOnboarding };
    return selector ? selector(state) : state;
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

describe('ProfileAnalysisScreen', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockCompleteOnboarding.mockClear();
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders analysis steps and cycles through them', () => {
    render(<ProfileAnalysisScreen />, { wrapper: Wrapper });
    expect(screen.getByText('Analysing your profile')).toBeTruthy();
    expect(screen.getByText('Fetching recent posts...')).toBeTruthy();

    // Step 0 → 1
    act(() => jest.advanceTimersByTime(1200));
    expect(screen.getByText('Detecting tone & style...')).toBeTruthy();

    // Step 1 → 2
    act(() => jest.advanceTimersByTime(1200));
    expect(screen.getByText('Building your voice profile...')).toBeTruthy();

    // Step 2 → 3 (Ready! becomes active)
    act(() => jest.advanceTimersByTime(1200));
    expect(screen.getByText('Ready!')).toBeTruthy();
    // onboarding not yet complete — done flag only set after interval exceeds steps
    expect(mockCompleteOnboarding).not.toHaveBeenCalled();

    // Step 3 → done (interval fires once more to exceed boundary)
    act(() => jest.advanceTimersByTime(1200));
    expect(mockCompleteOnboarding).toHaveBeenCalled();

    // Navigation timeout (600ms after done)
    act(() => jest.advanceTimersByTime(600));
    expect(mockReplace).toHaveBeenCalledWith('/drafts');
  });
});
