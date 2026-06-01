import React, { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import { lightTheme, darkTheme } from '@/theme/tokens';

type Theme = typeof lightTheme | typeof darkTheme;

const ThemeContext = createContext<{
  theme: Theme;
  isDark: boolean;
}>({
  theme: lightTheme,
  isDark: false,
});

interface ThemeProviderProps {
  children: React.ReactNode;
  forceDark?: boolean;
}

export function ThemeProvider({ children, forceDark }: ThemeProviderProps) {
  const deviceScheme = useColorScheme();
  const isDark = forceDark ?? deviceScheme === 'dark';
  const theme = isDark ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ theme, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme() must be called within a ThemeProvider.');
  }
  return context;
}
