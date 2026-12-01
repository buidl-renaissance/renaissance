import React from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  CatalogSection,
  fetchRegistryCatalog,
} from '../api/registry';
import { getCachedData, setCachedData } from '../utils/eventCache';

const CACHE_KEY = 'registry_catalog';

export const useRegistryApps = () => {
  const [sections, setSections] = React.useState<CatalogSection[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);
  const hasFetchedRef = React.useRef(false);
  const appStateRef = React.useRef<AppStateStatus>(AppState.currentState);

  const refresh = React.useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);

      if (!hasFetchedRef.current) {
        const cached = await getCachedData<CatalogSection[]>(CACHE_KEY);
        if (cached?.length) {
          setSections(cached);
        }
      }

      const next = await fetchRegistryCatalog();
      hasFetchedRef.current = true;
      setSections(next);
      await setCachedData(CACHE_KEY, next);
      setError(null);
    } catch (err) {
      console.error('Error fetching registry catalog:', err);
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  React.useEffect(() => {
    const onChange = (nextState: AppStateStatus) => {
      if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
        refresh(false);
      }
      appStateRef.current = nextState;
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [refresh]);

  return { sections, loading, error, refresh };
};
