'use client';

import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query';

/** Liste que le serveur rend par pages, sans total : tant qu'une page arrive pleine, il peut en rester. */
export function usePagedList<T>(queryKey: QueryKey, fetchPage: (page: number, size: number) => Promise<T[]>, { size = 20, refetchInterval }: { size?: number; refetchInterval?: number } = {}) {
    const query = useInfiniteQuery({
        queryKey,
        queryFn: ({ pageParam }) => fetchPage(pageParam, size),
        initialPageParam: 0,
        getNextPageParam: (last, pages) => (last.length === size ? pages.length : undefined),
        refetchInterval,
    });
    return { ...query, items: query.data?.pages.flat() ?? [] };
}
