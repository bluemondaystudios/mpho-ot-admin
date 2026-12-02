import { useCallback, useEffect, useState } from 'react';
import { db } from '../lib/db';

/**
 * Load data with `loader()` and re-run whenever `deps` change or reload() is
 * called. Returns { data, error, loading, reload }.
 */
export function useLoad(loader, deps = []) {
  const [state, setState] = useState({ data: undefined, error: null, loading: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    loader()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: undefined, error, loading: false }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

export const useList = (table, opts = {}, deps = []) =>
  useLoad(() => db.list(table, opts), [table, JSON.stringify(opts), ...deps]);

/** id → row lookup for a table, e.g. clients by id. */
export function useLookup(table) {
  const { data, ...rest } = useList(table);
  return { map: Object.fromEntries((data ?? []).map((r) => [r.id, r])), list: data ?? [], ...rest };
}
