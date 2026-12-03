import { useCallback, useEffect, useRef, useState } from 'react';

export function usePlaceSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const requestSeq = useRef(0);
  const debounceTimer = useRef(null);
  const activeController = useRef(null);

  const executeFetch = useCallback(async (searchTerm, requestId) => {
    activeController.current?.abort();
    const controller = new AbortController();
    activeController.current = controller;

    try {
      const params = new URLSearchParams({
        name: searchTerm,
        count: '8',
        language: 'en',
        format: 'json',
      });
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`,
        { signal: controller.signal }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.reason || 'Location search failed');
      if (requestId !== requestSeq.current) return;

      const list = Array.isArray(data.results) ? data.results : [];
      setResults(list);
      if (!list.length) {
        setError('No places matched. Try adding a country, like “Paris, France”.');
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (requestId === requestSeq.current) {
        setError('Location search failed. Please try again.');
      }
    } finally {
      if (requestId === requestSeq.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      activeController.current?.abort();
    };
  }, []);

  const updateQuery = useCallback(
    (value) => {
      setQuery(value);
      setError('');
      if (debounceTimer.current) clearTimeout(debounceTimer.current);

      const trimmed = value.trim();
      if (trimmed.length < 2) {
        requestSeq.current += 1;
        activeController.current?.abort();
        setResults([]);
        setLoading(false);
        return;
      }

      const requestId = ++requestSeq.current;
      setLoading(true);
      debounceTimer.current = setTimeout(() => {
        executeFetch(trimmed, requestId);
      }, 300);
    },
    [executeFetch]
  );

  const clearSearch = useCallback(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    requestSeq.current += 1;
    activeController.current?.abort();
    setQuery('');
    setResults([]);
    setError('');
    setLoading(false);
  }, []);

  const submitSearch = useCallback(
    (event) => {
      event?.preventDefault();
      if (debounceTimer.current) clearTimeout(debounceTimer.current);

      const trimmed = query.trim();
      setError('');
      if (trimmed.length < 2) {
        activeController.current?.abort();
        setResults([]);
        setLoading(false);
        setError('Enter at least two characters to search.');
        return;
      }

      const requestId = ++requestSeq.current;
      setLoading(true);
      executeFetch(trimmed, requestId);
    },
    [query, executeFetch]
  );

  return {
    query,
    results,
    error,
    loading,
    updateQuery,
    clearSearch,
    submitSearch,
  };
}
