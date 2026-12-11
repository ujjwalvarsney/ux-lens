'use client';

import { useState, useEffect, useCallback } from 'react';
import * as storage from '@/lib/storage';

export function useCustomInstructions() {
  const [value, setValueState] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setValueState(storage.getCustomInstructions());
    setIsLoaded(true);
  }, []);

  const setValue = useCallback((next: string) => {
    storage.setCustomInstructions(next);
    setValueState(next);
  }, []);

  return { value, setValue, isLoaded };
}
