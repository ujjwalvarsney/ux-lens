'use client';

import { useState, useEffect, useCallback } from 'react';
import * as storage from '@/lib/storage';
import { DEFAULT_SEARCH_PROVIDER, type SearchProviderConfig } from '@/lib/search-tool';

export function useSearchProvider() {
  const [value, setValueState] = useState<SearchProviderConfig>(DEFAULT_SEARCH_PROVIDER);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setValueState(storage.getSearchProvider());
    setIsLoaded(true);
  }, []);

  const setValue = useCallback((next: SearchProviderConfig) => {
    storage.setSearchProvider(next);
    setValueState(next);
  }, []);

  return { value, setValue, isLoaded };
}
