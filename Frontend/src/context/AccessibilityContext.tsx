import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, type ReactNode } from 'react';

export type FontSize = 'small' | 'medium' | 'large';
export type ThemeMode = 'dark' | 'light';

interface AccessibilityContextType {
  fontSize: FontSize;
  highContrast: boolean;
  theme: ThemeMode;
  setFontSize: (size: FontSize) => void;
  toggleHighContrast: () => void;
  setTheme: (theme: ThemeMode) => void;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

const FONT_SIZE_KEY = 'atomic-font-size';
const HIGH_CONTRAST_KEY = 'atomic-high-contrast';
const THEME_KEY = 'atomic-theme';

export const AccessibilityProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [fontSize, setFontSizeState] = useState<FontSize>(
    () => (localStorage.getItem(FONT_SIZE_KEY) as FontSize) || 'medium',
  );
  const [highContrast, setHighContrastState] = useState<boolean>(
    () => localStorage.getItem(HIGH_CONTRAST_KEY) === 'true',
  );
  const [theme, setThemeState] = useState<ThemeMode>(() => (localStorage.getItem(THEME_KEY) as ThemeMode) || 'dark');

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('font-size-small', 'font-size-medium', 'font-size-large');
    root.classList.add(`font-size-${fontSize}`);
    localStorage.setItem(FONT_SIZE_KEY, fontSize);
  }, [fontSize]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('high-contrast', highContrast);
    localStorage.setItem(HIGH_CONTRAST_KEY, String(highContrast));
  }, [highContrast]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const setFontSize = useCallback((size: FontSize) => setFontSizeState(size), []);
  const toggleHighContrast = useCallback(() => setHighContrastState((prev) => !prev), []);
  const setTheme = useCallback((next: ThemeMode) => setThemeState(next), []);

  const value = useMemo(
    () => ({
      fontSize,
      highContrast,
      theme,
      setFontSize,
      toggleHighContrast,
      setTheme,
    }),
    [fontSize, highContrast, theme, setFontSize, toggleHighContrast, setTheme],
  );

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
};

export const useAccessibility = (): AccessibilityContextType => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
};
