import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

const PAGE_SIZE = 20;

export function usePaginatedList(fetcher) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filtering, setFiltering] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);

  const pageRef = useRef(0);
  const hasLoadedRef = useRef(false);
  const requestIdRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const hasMoreRef = useRef(true);

  const loadFirstPage = useCallback(
    async ({ isRefresh = false } = {}) => {
      const reqId = ++requestIdRef.current;
      loadingMoreRef.current = false;
      setLoadingMore(false);
      setError(null);

      if (isRefresh) {
        setRefreshing(true);
      } else if (!hasLoadedRef.current) {
        setLoading(true);
      } else {
        setFiltering(true);
      }

      try {
        const result = await fetcher({ page: 0, pageSize: PAGE_SIZE });
        if (reqId !== requestIdRef.current) return;

        setItems(result.items);
        pageRef.current = 0;
        hasMoreRef.current = result.hasMore;
        setHasMore(result.hasMore);
        hasLoadedRef.current = true;
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        setError(err.message || 'Unable to load data.');
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
          setFiltering(false);
        }
      }
    },
    [fetcher]
  );

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMoreRef.current || !hasLoadedRef.current) {
      return;
    }

    const reqId = requestIdRef.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setError(null);

    try {
      const nextPage = pageRef.current + 1;
      const result = await fetcher({ page: nextPage, pageSize: PAGE_SIZE });
      if (reqId !== requestIdRef.current) return;

      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const uniqueNext = result.items.filter((item) => !seen.has(item.id));
        return [...prev, ...uniqueNext];
      });
      pageRef.current = nextPage;
      hasMoreRef.current = result.hasMore;
      setHasMore(result.hasMore);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err.message || 'Unable to load more items.');
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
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
    filtering,
    loadingMore,
    hasMore,
    error,
    refresh,
    loadMore,
    retry,
  };
}
