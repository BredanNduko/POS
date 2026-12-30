import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

/** Loads something from the API and lets the page load it again after a change. */
export function useList(path, empty = []) {
  const [data, setData] = useState(empty);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const reload = useCallback(
    () =>
      api.get(path)
        .then((result) => { setData(result); setError(''); })
        .catch((problem) => setError(problem.message))
        .finally(() => setLoading(false)),
    [path],
  );
  useEffect(() => { reload(); }, [reload]);
  return { data, error, loading, reload };
}
