import { useMemo } from 'react';

import { useThreadStore } from '@/store/threadStore';
import { groupThreadsByDate, toRows } from '../utils/groupThreadsByDate';

/** Threads filtered by the search query, grouped by date, flattened for the list. */
export function useThreadList() {
  const threads = useThreadStore((state) => state.threads);
  const query = useThreadStore((state) => state.searchQuery);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return threads;
    return threads.filter(
      (thread) =>
        thread.title.toLowerCase().includes(needle) ||
        thread.preview.toLowerCase().includes(needle)
    );
  }, [query, threads]);

  const rows = useMemo(() => toRows(groupThreadsByDate(filtered)), [filtered]);

  return { rows, isFiltered: query.trim().length > 0, total: threads.length };
}
