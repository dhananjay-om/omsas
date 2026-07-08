'use client';
import { createContext, useContext } from 'react';
import type { StoreThemeConfig } from './theme';

const ThemeContext = createContext<StoreThemeConfig | null>(null);

export function ThemeProvider({
  value,
  children,
}: {
  value: StoreThemeConfig | null;
  children: React.ReactNode;
}) {
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeConfig(): StoreThemeConfig | null {
  return useContext(ThemeContext);
}
