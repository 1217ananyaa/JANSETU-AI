import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { GlobalFilters, LanguageCode } from '@shared/types';
import { TRANSLATIONS, type TranslationBundle } from '@/locales/translations';
import { api } from '@/services/api';

export interface UserSession {
  role: 'citizen' | 'officer' | 'nodal_admin';
  displayName: string;
  district?: string;
  mode: 'demo' | 'token';
}

interface AppContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: TranslationBundle;
  filters: GlobalFilters;
  setFilters: React.Dispatch<React.SetStateAction<GlobalFilters>>;
  resetFilters: () => void;
  demoTourOpen: boolean;
  setDemoTourOpen: (open: boolean) => void;
  demoStep: number;
  setDemoStep: (step: number) => void;
  resetDemoAll: () => Promise<void>;
  isResettingDemo: boolean;
  session: UserSession | null;
  loginSession: (next: UserSession, officerToken?: string) => void;
  logoutSession: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('jansetu-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('jansetu-lang');
    return saved === 'hi' ? 'hi' : 'en';
  });

  const [session, setSession] = useState<UserSession | null>(() => {
    try {
      const raw = sessionStorage.getItem('jansetu-session');
      return raw ? (JSON.parse(raw) as UserSession) : null;
    } catch {
      return null;
    }
  });

  const [filters, setFilters] = useState<GlobalFilters>({});
  const [demoTourOpen, setDemoTourOpen] = useState(false);
  const [demoStep, setDemoStep] = useState(0);
  const [isResettingDemo, setIsResettingDemo] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('jansetu-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem('jansetu-lang', language);
  }, [language]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  const setLanguage = (lang: LanguageCode) => setLanguageState(lang);
  const resetFilters = () => setFilters({});

  const loginSession = (next: UserSession, officerToken?: string) => {
    setSession(next);
    sessionStorage.setItem('jansetu-session', JSON.stringify(next));
    if (officerToken && officerToken.trim()) {
      sessionStorage.setItem('jansetu-officer-token', officerToken.trim());
    } else {
      sessionStorage.removeItem('jansetu-officer-token');
    }
  };

  const logoutSession = () => {
    setSession(null);
    sessionStorage.removeItem('jansetu-session');
    sessionStorage.removeItem('jansetu-officer-token');
  };

  const resetDemoAll = async () => {
    setIsResettingDemo(true);
    try {
      await api.resetDemo();
      setFilters({});
      setDemoStep(0);
      await queryClient.invalidateQueries();
    } finally {
      setIsResettingDemo(false);
    }
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        language,
        setLanguage,
        t: TRANSLATIONS[language],
        filters,
        setFilters,
        resetFilters,
        demoTourOpen,
        setDemoTourOpen,
        demoStep,
        setDemoStep,
        resetDemoAll,
        isResettingDemo,
        session,
        loginSession,
        logoutSession,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
