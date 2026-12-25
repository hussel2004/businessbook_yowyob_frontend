'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Search } from 'lucide-react';

import { EmptyState } from '@/components/ui/empty-state';
import { FilterBar } from '@/components/ui/filter-bar';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebounce } from '@/lib/hooks/use-debounce';
import { useSelectedParam } from '@/lib/hooks/use-selected-param';
import { cn } from '@/lib/utils/cn';
import type { PageResponse } from '@/types/api';

interface AdminListProps<T, F extends string> {
    /** Nom de la liste dans le cache */
    name: string;
    filterLabel: string;
    /** Le premier est choisi à l'arrivée ; un autre se choisit aussi par l'adresse, « ?filter=suspended » */
    filters: { value: F; label: string }[];
    /** Ce qu'on peut taper ; sans lui, pas de champ de recherche */
    searchLabel?: string;
    fetchPage: (query: { search?: string; filter: F; page: number; size: number }) => Promise<PageResponse<T>>;
    empty: string;
    children: (item: T) => ReactNode;
}

/** Liste de l'administration : recherche, filtre et pages. */
export function AdminList<T extends { id: string }, F extends string>({ name, filterLabel, filters, searchLabel, fetchPage, empty, children }: AdminListProps<T, F>) {
    const tCommon = useTranslations('common');
    const [chosen, choose] = useSelectedParam('filter');
    const filter = filters.find((f) => f.value === chosen)?.value ?? filters[0]!.value;
    const [text, setText] = useState('');
    const search = useDebounce(text.trim(), 300);
    const [page, setPage] = useState(1);

    const { data, error, refetch, isPlaceholderData } = useQuery({
        queryKey: ['admin', name, filter, search, page],
        queryFn: () => fetchPage({ search: search || undefined, filter, page: page - 1, size: 20 }),
        placeholderData: keepPreviousData,
    });
    // La dernière ligne d'une page vient d'être traitée : revenir à la page d'avant
    const lastPage = Math.max(data?.totalPages ?? page, 1);
    useEffect(() => {
        if (page > lastPage) setPage(lastPage);
    }, [page, lastPage]);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <FilterBar label={filterLabel} options={filters} value={filter} onChange={(value) => { choose(value); setPage(1); }} />
                {searchLabel && (
                    <div className="relative w-full sm:w-80">
                        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
                        <Input type="search" aria-label={searchLabel} placeholder={searchLabel} value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} className="pl-9" />
                    </div>
                )}
            </div>
            {error && !data ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                : !data ? <Skeleton className="h-64 rounded-xl" />
                    : data.content.length === 0 ? <EmptyState icon="search" title={empty} />
                        : (
                            <ul className={cn('space-y-3 transition-opacity', isPlaceholderData && 'opacity-60')} aria-busy={isPlaceholderData}>
                                {data.content.map((item) => <li key={item.id} className="rounded-xl border bg-card p-4">{children(item)}</li>)}
                            </ul>
                        )}
            {!!data && <Pagination currentPage={page} totalPages={data.totalPages} onPageChange={setPage} />}
        </div>
    );
}
