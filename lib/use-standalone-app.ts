'use client';

import { useEffect, useState } from 'react';

/** True when opened as an installed PWA / TWA (not a regular browser tab). */
export function useStandaloneApp(): boolean {
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    setStandalone(
      window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true,
    );
  }, []);

  return standalone;
}
