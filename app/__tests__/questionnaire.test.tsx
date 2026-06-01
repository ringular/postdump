import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { SafeAreaProvider, Metrics } from 'react-native-safe-area-context';
import QuestionnaireScreen from '../(onboarding)/questionnaire';
import { ThemeProvider } from '@/theme';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('@/store', () => ({
  useAppStore: (selector: any) => {
    const state = {
      setQuestionnaire: jest.fn(),
    };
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

describe('QuestionnaireScreen', () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  it('renders step 1: Writing Style', () => {
    render(<QuestionnaireScreen />, { wrapper: Wrapper });
    expect(screen.getByText('How would you describe your writing style?')).toBeTruthy();
    expect(screen.getByText('Casual')).toBeTruthy();
    expect(screen.getByText('Formal')).toBeTruthy();
  });

  it('moves to step 2 when Next is tapped', () => {
    render(<QuestionnaireScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByText('Next'));
    expect(screen.getByText('What topics do you write about?')).toBeTruthy();
  });

  it('requires at least one topic on step 2', () => {
    render(<QuestionnaireScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByText('Next')); // step 1 → 2
    // Step 2 with no topics selected: Next should be disabled
    const nextBtn = screen.getByText('Next');
    fireEvent.press(nextBtn);
    // Should still be on step 2 because validation fails
    expect(screen.getByText('What topics do you write about?')).toBeTruthy();
  });

  it('selecting a topic enables continue on step 2', () => {
    render(<QuestionnaireScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByText('Next')); // step 1 → 2
    fireEvent.press(screen.getByText('Tech'));
    fireEvent.press(screen.getByText('Next'));
    expect(screen.getByText('Any topics or words you want to avoid?')).toBeTruthy();
  });

  it('navigates through all steps and submits', () => {
    render(<QuestionnaireScreen />, { wrapper: Wrapper });

    // Step 1 → 2
    fireEvent.press(screen.getByText('Next'));
    fireEvent.press(screen.getByText('Tech'));

    // Step 2 → 3
    fireEvent.press(screen.getByText('Next'));

    // Step 3 → 4
    fireEvent.press(screen.getByText('Next'));

    // Step 4 → 5
    fireEvent.press(screen.getByText('Next'));

    // Step 5: must select a platform
    expect(screen.getByText('Where do you want to post?')).toBeTruthy();
    fireEvent(screen.getByText('LinkedIn').parent!, 'valueChange', true);

    fireEvent.press(screen.getByText('Continue'));
    expect(mockPush).toHaveBeenCalledWith('/connect');
  });
});
