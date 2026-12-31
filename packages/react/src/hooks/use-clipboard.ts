'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface ClipboardState {
  /** `copied` and `failed` go back to `idle` after the timeout. */
  status: 'idle' | 'copied' | 'failed';
  copy: (text: string) => Promise<boolean>;
}

/** Copies text and remembers for a moment whether it worked. */
export function useClipboard(timeout = 2000): ClipboardState {
  const [status, setStatus] = useState<ClipboardState['status']>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(
    async (text: string) => {
      let worked = true;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // Missing on insecure origins, and refused without permission.
        worked = false;
      }
      setStatus(worked ? 'copied' : 'failed');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setStatus('idle'), timeout);
      return worked;
    },
    [timeout],
  );

  return { status, copy };
}
