import { useCallback, useEffect, useRef, useState } from 'react';

interface Resource<T> {
  data?: T;
  error?: unknown;
  loading: boolean;
}

/** Loads data when mounted or when `load` changes. `load` must be stable. */
export function useResource<T>(load: () => Promise<T>) {
  const [state, setState] = useState<Resource<T>>({ loading: true });
  const latest = useRef(0);

  const run = useCallback(() => {
    const call = ++latest.current;
    load().then(
      (data) => call === latest.current && setState({ data, loading: false }),
      (error: unknown) =>
        call === latest.current && setState((old) => ({ ...old, error, loading: false })),
    );
  }, [load]);

  useEffect(() => {
    run();
    return () => {
      // A plain counter, not a DOM node: the latest value is the one wanted.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      latest.current++;
    };
  }, [run]);

  const reload = useCallback(() => {
    setState((old) => ({ data: old.data, loading: true }));
    run();
  }, [run]);

  /** Newer data that arrived some other way; a load still in progress is ignored. */
  const replace = useCallback((data: T) => {
    latest.current++;
    setState({ data, loading: false });
  }, []);

  return { ...state, reload, replace };
}
