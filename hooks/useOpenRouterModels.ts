'use client';

import { useState, useEffect } from 'react';
import type { ModelOption } from '@/lib/constants';

export function useOpenRouterModels(enabled: boolean) {
  const [models, setModels] = useState<ModelOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  useEffect(() => {
    if (!enabled || fetched) return;
    setIsLoading(true);
    setFetched(true);
    fetch('/api/openrouter-models')
      .then((res) => res.json())
      .then((data) => setModels(data.models ?? []))
      .catch(() => setModels([]))
      .finally(() => setIsLoading(false));
  }, [enabled, fetched]);

  return { models, isLoading };
}
