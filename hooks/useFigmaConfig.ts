'use client';

import { useState, useEffect, useCallback } from 'react';
import * as storage from '@/lib/storage';
import type { FigmaConfig } from '@/lib/figma';

export function useFigmaConfig() {
  const [value, setValueState] = useState<FigmaConfig>({ token: '', fileUrl: '' });

  useEffect(() => {
    setValueState(storage.getFigmaConfig());
  }, []);

  const setValue = useCallback((next: FigmaConfig) => {
    storage.setFigmaConfig(next);
    setValueState(next);
  }, []);

  return { value, setValue };
}
