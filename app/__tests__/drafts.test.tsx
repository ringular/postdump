import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react-native';
import { SafeAreaProvider, Metrics } from 'react-native-safe-area-context';
import DraftsScreen from '../(tabs)/drafts';
import { ThemeProvider } from '@/theme';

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

const mockStoreWrapper = {
  state: {
    drafts: [] as any[],
    approvedDraftIds: [] as string[],
    rejectedDraftIds: [] as string[],
    currentDraftIndex: 0,
    approveDraft: jest.fn(),
    rejectDraft: jest.fn(),
    markRefining: jest.fn(),
    moveNext: jest.fn(),
  },
};

jest.mock('@/store', () => {
  const mockFn = (selector?: any) => {
    const s = mockStoreWrapper.state;
    return selector ? selector(s) : s;
  };
  mockFn.setState = (updater: any) => {
    const s = mockStoreWrapper.state;
    if (typeof updater === 'function') {
      mockStoreWrapper.state = { ...s, ...updater(s) };
    } else {
      mockStoreWrapper.state = { ...s, ...updater };
    }
  };
  return { useAppStore: mockFn };
});

const MOCK_DRAFT = {
  id: 'd1',
  platform: 'linkedin',
  body: 'Test body content',
  status: 'new',
  revisionCount: 0,
  createdAt: new Date().toISOString(),
};

describe('DraftsScreen', () => {
  beforeEach(() => {
    mockStoreWrapper.state = {
      drafts: [MOCK_DRAFT],
      approvedDraftIds: [],
      rejectedDraftIds: [],
      currentDraftIndex: 0,
      approveDraft: jest.fn((id: string) => {
        mockStoreWrapper.state.approvedDraftIds.push(id);
        mockStoreWrapper.state.currentDraftIndex += 1;
      }),
      rejectDraft: jest.fn((id: string) => {
        mockStoreWrapper.state.rejectedDraftIds.push(id);
        mockStoreWrapper.state.drafts = mockStoreWrapper.state.drafts.filter((d: any) => d.id !== id);
        mockStoreWrapper.state.currentDraftIndex += 1;
      }),
      markRefining: jest.fn(),
      moveNext: jest.fn(() => {
        mockStoreWrapper.state.currentDraftIndex += 1;
      }),
    };
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('renders header with remaining count', () => {
    render(<DraftsScreen />, { wrapper: Wrapper });
    expect(screen.getByText('Drafts')).toBeTruthy();
    expect(screen.getByText(/1 draft awaiting review/)).toBeTruthy();
  });

  it('shows current draft card', () => {
    render(<DraftsScreen />, { wrapper: Wrapper });
    expect(screen.getByText('LINKEDIN')).toBeTruthy();
    expect(screen.getByText('Test body content')).toBeTruthy();
  });

  it('shows empty state when queue is done', () => {
    mockStoreWrapper.state.currentDraftIndex = 1;
    mockStoreWrapper.state.drafts = [MOCK_DRAFT];
    render(<DraftsScreen />, { wrapper: Wrapper });
    expect(screen.getByText('Queue cleared!')).toBeTruthy();
  });

  it('approves a draft on right swipe', () => {
    render(<DraftsScreen />, { wrapper: Wrapper });
    const approveBtn = screen.getByText('✓');
    fireEvent.press(approveBtn);
    act(() => { jest.advanceTimersByTime(350); });
    expect(mockStoreWrapper.state.approveDraft).toHaveBeenCalledWith('d1');
    expect(mockStoreWrapper.state.approvedDraftIds).toContain('d1');
  });

  it('discards a draft on left swipe', () => {
    render(<DraftsScreen />, { wrapper: Wrapper });
    const discardBtn = screen.getByText('✕');
    fireEvent.press(discardBtn);
    act(() => { jest.advanceTimersByTime(350); });
    expect(mockStoreWrapper.state.rejectDraft).toHaveBeenCalledWith('d1');
    expect(mockStoreWrapper.state.rejectedDraftIds).toContain('d1');
  });

  it('refines a draft on up swipe', () => {
    render(<DraftsScreen />, { wrapper: Wrapper });
    const refineBtn = screen.getByText('↑');
    fireEvent.press(refineBtn);
    act(() => { jest.advanceTimersByTime(350); });
    expect(mockStoreWrapper.state.markRefining).toHaveBeenCalledWith('d1');
    expect(mockStoreWrapper.state.moveNext).toHaveBeenCalled();
  });

  it('shows approved drafts in footer', () => {
    mockStoreWrapper.state.approvedDraftIds = ['d1'];
    render(<DraftsScreen />, { wrapper: Wrapper });
    expect(screen.getByText('Approved (1)')).toBeTruthy();
  });
});
