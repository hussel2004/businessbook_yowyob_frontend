'use client';

import { Suspense, useState } from 'react';
import dynamic from 'next/dynamic';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { LocatedAgency } from '@/components/features/map/business-map';
import { BusinessLogo } from '@/components/features/organizations/business-logo';
import { SearchToolbar } from '@/components/features/search/search-toolbar';
import { Button } from '@/components/ui/button';
import { searchAgencies, type AgencySummary } from '@/lib/api/public';
import { useSearchCriteria } from '@/lib/hooks/use-search-criteria';
import { cn } from '@/lib/utils/cn';

const BusinessMap = dynamic(() => import('@/components/features/map/business-map'), {
    ssr: false,
    loading: () => <div className="h-full animate-pulse bg-muted" />,
});

const isLocated = (agency: AgencySummary): agency is LocatedAgency => agency.latitude != null && agency.longitude != null;

function MapResults() {
    const t = useTranslations('search');
    const tCommon = useTranslations('common');
    const search = useSearchCriteria();
    const [selected, setSelected] = useState<string | null>(null);
    const { page: _page, sort: _sort, ...criteria } = search.criteria;
    const { data: agencies = [], isPending, isError, refetch } = useQuery({
        queryKey: ['search-map', criteria],
        queryFn: () => searchAgencies({ ...criteria, size: 200 }),
        placeholderData: keepPreviousData,
    });
    const { lat, lon, radius = 10 } = criteria;

    return (
        <div className="container-wrapper space-y-4 py-8">
            <h1 className="text-2xl font-bold md:text-3xl">{t('mapTitle')}</h1>
            <SearchToolbar view="map" search={search} />
            <p className="text-sm text-muted-foreground" role="status">
                {isError ? <>{t('loadError')} <Button variant="link" className="h-auto p-0" onClick={() => refetch()}>{tCommon('retry')}</Button></>
                    : !isPending && t('mapCount', { count: agencies.length })}
            </p>
            <div className="grid gap-4 lg:h-[calc(100vh-10rem)] lg:min-h-[30rem] lg:grid-cols-[22rem_1fr]">
                <div className="isolate h-[60vh] overflow-hidden rounded-xl border lg:order-last lg:h-full">
                    <BusinessMap
                        agencies={agencies.filter(isLocated)}
                        around={lat != null && lon != null ? { lat, lon, radius } : null}
                        selected={selected}
                        onSearchHere={(around) => search.change({ ...around, city: undefined })}
                    />
                </div>
                <ul className="space-y-2 lg:overflow-y-auto">
                    {agencies.map((agency) => (
                        <li key={agency.id}>
                            <button
                                type="button"
                                disabled={!isLocated(agency)}
                                aria-pressed={selected === agency.id}
                                onClick={() => setSelected(agency.id)}
                                className={cn('flex w-full items-center gap-3 rounded-lg border bg-card p-3 text-left text-sm transition-colors enabled:hover:bg-accent', selected === agency.id && 'border-primary')}
                            >
                                <BusinessLogo name={agency.organizationName} url={agency.logoUrl} className="h-11 w-11 text-base" />
                                <span className="min-w-0">
                                    <span className="block truncate font-semibold">{agency.organizationName}</span>
                                    <span className="block truncate text-muted-foreground">{[agency.name, agency.city].filter(Boolean).join(' · ')}</span>
                                    {!isLocated(agency) && <span className="block text-muted-foreground">{t('notLocated')}</span>}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

export default function MapPage() {
    return <Suspense><MapResults /></Suspense>;
}
