'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

type ViewMode = 'mobile' | 'desktop';

type ViewModeCtx = {
  mode: ViewMode;
  toggle: () => void;
  isMobileDevice: boolean;
};

const Ctx = createContext<ViewModeCtx>({
  mode: 'mobile',
  toggle: () => {},
  isMobileDevice: false,
});

const STORAGE_KEY = 'charmiq-view';

export function ViewModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ViewMode>('desktop');
  const [isMobileDevice, setIsMobileDevice] = useState(false);

  useEffect(() => {
    // Clear legacy DevSizeToggle body overrides so AppShell controls layout
    document.body.style.maxWidth = '';
    document.body.style.margin = '';

    const mobile = window.matchMedia('(max-width: 767px)').matches;
    setIsMobileDevice(mobile);
    if (mobile) {
      setMode('mobile');
      return;
    }
    const saved = localStorage.getItem(STORAGE_KEY) as ViewMode | null;
    if (saved === 'mobile' || saved === 'desktop') {
      setMode(saved);
      return;
    }
    // Migrate from older dev toggle key if present
    const legacy = localStorage.getItem('dev_view_mode') as ViewMode | null;
    if (legacy === 'mobile' || legacy === 'desktop') {
      setMode(legacy);
      localStorage.setItem(STORAGE_KEY, legacy);
    }
  }, []);

  const toggle = useCallback(() => {
    setMode((prev) => {
      const next = prev === 'mobile' ? 'desktop' : 'mobile';
      localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  return <Ctx.Provider value={{ mode, toggle, isMobileDevice }}>{children}</Ctx.Provider>;
}

export function useViewMode() {
  return useContext(Ctx);
}
