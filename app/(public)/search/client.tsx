'use client';

import { Suspense } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { AdPopup } from '@/components/features/ads/ad-popup';
import { AdSlot } from '@/components/features/ads/ad-slot';
import { BusinessCard } from '@/components/features/organizations/business-card';
import { SearchToolbar } from '@/components/features/search/search-toolbar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { searchOrganizations } from '@/lib/api/public';
import { useSearchCriteria } from '@/lib/hooks/use-search-criteria';
import { cn } from '@/lib/utils/cn';

function SearchResults() {
    const t = useTranslations('search');
    const tCommon = useTranslations('common');
    const search = useSearchCriteria();
    const { criteria, change, clear } = search;
    const { data, isPending, isError, isPlaceholderData, refetch } = useQuery({
        queryKey: ['search', criteria],
        queryFn: () => searchOrganizations({ ...criteria, size: 20 }),
        placeholderData: keepPreviousData,
    });

    return (
        <div className="container-wrapper space-y-6 py-8">
            <h1 className="text-2xl font-bold md:text-3xl">{t('title')}</h1>
            <SearchToolbar view="list" search={search} />
            {isError ? (
                <EmptyState icon="error" title={t('loadError')} action={<Button onClick={() => refetch()}>{tCommon('retry')}</Button>} />
            ) : isPending ? (
                <div className="grid gap-4 lg:grid-cols-2">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}</div>
            ) : data.content.length === 0 ? (
                <EmptyState icon="search" title={t('emptyTitle')} description={t('emptyHint')} action={<Button variant="outline" onClick={clear}>{t('clear')}</Button>} />
            ) : (
                <>
                    <p className="text-sm text-muted-foreground" role="status">{t('count', { count: data.totalElements })}</p>
                    <ul className={cn('grid gap-4 transition-opacity lg:grid-cols-2', isPlaceholderData && 'opacity-60')}>
                        {data.content.map((organization) => <li key={organization.id}><BusinessCard organization={organization} /></li>)}
                    </ul>
                    <AdSlot slot="SEARCH_SIDEBAR" />
                    <Pagination currentPage={criteria.page + 1} totalPages={data.totalPages} onPageChange={(page) => change({ page: page - 1 })} />
                </>
            )}
            <AdPopup />
        </div>
    );
}

export default function SearchPage() {
    return <Suspense><SearchResults /></Suspense>;
}
