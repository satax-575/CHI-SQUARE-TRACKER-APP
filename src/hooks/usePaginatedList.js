import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

const PAGE_SIZE = 20;

export function usePaginatedList(fetcher) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);

  const pageRef = useRef(0);
  const hasLoadedRef = useRef(false);
  const inFlightRef = useRef(false);
  const hasMoreRef = useRef(true);

  const loadFirstPage = useCallback(
    async ({ isRefresh = false } = {}) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      setError(null);

      if (isRefresh) {
        setRefreshing(true);
      } else if (!hasLoadedRef.current) {
        setLoading(true);
      }

      try {
        const result = await fetcher({ page: 0, pageSize: PAGE_SIZE });
        setItems(result.items);
        pageRef.current = 0;
        hasMoreRef.current = result.hasMore;
        setHasMore(result.hasMore);
        hasLoadedRef.current = true;
      } catch (err) {
        setError(err.message || 'Unable to load data.');
      } finally {
        setLoading(false);
        setRefreshing(false);
        inFlightRef.current = false;
      }
    },
    [fetcher]
  );

  const loadMore = useCallback(async () => {
    if (inFlightRef.current || !hasMoreRef.current || !hasLoadedRef.current) {
      return;
    }

    inFlightRef.current = true;
    setLoadingMore(true);
    setError(null);

    try {
      const nextPage = pageRef.current + 1;
      const result = await fetcher({ page: nextPage, pageSize: PAGE_SIZE });
      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const uniqueNext = result.items.filter((item) => !seen.has(item.id));
        return [...prev, ...uniqueNext];
      });
      pageRef.current = nextPage;
      hasMoreRef.current = result.hasMore;
      setHasMore(result.hasMore);
    } catch (err) {
      setError(err.message || 'Unable to load more items.');
    } finally {
      setLoadingMore(false);
      inFlightRef.current = false;
    }
  }, [fetcher]);

  useFocusEffect(
    useCallback(() => {
      loadFirstPage();
    }, [loadFirstPage])
  );

  const refresh = useCallback(() => loadFirstPage({ isRefresh: true }), [loadFirstPage]);
  const retry = useCallback(() => loadFirstPage(), [loadFirstPage]);

  return {
    items,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    error,
    refresh,
    loadMore,
    retry,
  };
}
