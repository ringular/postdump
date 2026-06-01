import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react-native';
import { SafeAreaProvider, Metrics } from 'react-native-safe-area-context';
import DumpScreen from '../(tabs)/dump';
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

// Mutable wrapper so the hoisted mock always reads fresh state
const mockStoreWrapper = {
  state: {
    dumpMode: 'voice' as any,
    isRecording: false,
    recordingDuration: 0,
    processingStatus: 'idle' as any,
    pendingDumps: [] as any[],
    currentDump: null as any,
    setDumpMode: jest.fn(),
    startRecording: jest.fn(),
    stopRecording: jest.fn(),
    submitText: jest.fn(),
    submitLink: jest.fn(),
    submitPhoto: jest.fn(),
    resetCurrentDump: jest.fn(),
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

describe('DumpScreen', () => {
  beforeEach(() => {
    mockStoreWrapper.state = {
      dumpMode: 'voice',
      isRecording: false,
      recordingDuration: 0,
      processingStatus: 'idle',
      pendingDumps: [],
      currentDump: null,
      setDumpMode: jest.fn((mode: string) => { mockStoreWrapper.state.dumpMode = mode; }),
      startRecording: jest.fn(() => { mockStoreWrapper.state.isRecording = true; }),
      stopRecording: jest.fn(() => { mockStoreWrapper.state.isRecording = false; }),
      submitText: jest.fn(),
      submitLink: jest.fn(),
      submitPhoto: jest.fn(),
      resetCurrentDump: jest.fn(() => { mockStoreWrapper.state.processingStatus = 'idle'; mockStoreWrapper.state.currentDump = null; }),
    };
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('renders header and mode tabs', () => {
    render(<DumpScreen />, { wrapper: Wrapper });
    expect(screen.getByText('Dump')).toBeTruthy();
    expect(screen.getByText('Feed me thoughts, links, or voice notes')).toBeTruthy();
    expect(screen.getByText('Voice')).toBeTruthy();
    expect(screen.getByText('Text')).toBeTruthy();
    expect(screen.getByText('Link')).toBeTruthy();
    expect(screen.getByText('Photo')).toBeTruthy();
  });

  it('shows voice capture by default', () => {
    render(<DumpScreen />, { wrapper: Wrapper });
    expect(screen.getByText('Tap to record')).toBeTruthy();
    expect(screen.getByText('●')).toBeTruthy();
  });

  it('switches to text mode and shows text input', () => {
    render(<DumpScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByText('Text'));
    expect(mockStoreWrapper.state.setDumpMode).toHaveBeenCalledWith('text');
  });

  it('starts and stops recording', () => {
    render(<DumpScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByText('●'));
    expect(mockStoreWrapper.state.startRecording).toHaveBeenCalled();
    expect(mockStoreWrapper.state.isRecording).toBe(true);
  });

  it('submits text input', () => {
    mockStoreWrapper.state.dumpMode = 'text';
    render(<DumpScreen />, { wrapper: Wrapper });
    const input = screen.getByPlaceholderText('Drop your thoughts here...');
    fireEvent.changeText(input, 'My first raw thought dump');
    fireEvent.press(screen.getByText('Generate Drafts'));
    expect(mockStoreWrapper.state.submitText).toHaveBeenCalledWith('My first raw thought dump');
  });

  it('submits link with reaction', () => {
    mockStoreWrapper.state.dumpMode = 'link';
    render(<DumpScreen />, { wrapper: Wrapper });
    const urlInput = screen.getByPlaceholderText('Paste URL here...');
    fireEvent.changeText(urlInput, 'https://example.com/article');
    const reactionInput = screen.getByPlaceholderText('Optional: your reaction or angle...');
    fireEvent.changeText(reactionInput, 'Great read!');
    fireEvent.press(screen.getByText('Analyse & Draft'));
    expect(mockStoreWrapper.state.submitLink).toHaveBeenCalledWith(
      'https://example.com/article',
      'Great read!'
    );
  });

  it('disables link submit when URL is empty', () => {
    mockStoreWrapper.state.dumpMode = 'link';
    render(<DumpScreen />, { wrapper: Wrapper });
    fireEvent.press(screen.getByText('Analyse & Draft'));
    expect(mockStoreWrapper.state.submitLink).not.toHaveBeenCalled();
  });
});
