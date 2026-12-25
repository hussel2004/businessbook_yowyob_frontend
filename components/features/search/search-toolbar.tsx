'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { BadgeCheck, List, LocateFixed, Map, ShoppingBag, X, type LucideIcon } from 'lucide-react';
import { Select } from '@/components/ui/select';
import { getCategories } from '@/lib/api/public';
import { NO_POINT, type useSearchCriteria } from '@/lib/hooks/use-search-criteria';
import { cn } from '@/lib/utils/cn';
import { currentPosition } from '@/lib/utils/position';
import { SearchBox } from './search-box';

const SORTS = ['rating', 'newest', 'name'] as const;
const RADII = [2, 5, 10, 25, 50];

function Toggle({ icon: Icon, active, onClick, disabled, children }: { icon: LucideIcon; active: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
    return (
        <button
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={onClick}
            className={cn('flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors disabled:opacity-60',
                active ? 'border-primary bg-primary/10 text-primary dark:text-primary-300' : 'bg-background hover:bg-accent')}
        >
            <Icon className="h-4 w-4" aria-hidden /> {children}
        </button>
    );
}

/** Recherche et filtres, les mêmes au-dessus de la liste et de la carte. */
export function SearchToolbar({ view, search }: { view: 'list' | 'map'; search: ReturnType<typeof useSearchCriteria> }) {
    const t = useTranslations('search');
    const { criteria, change, query } = search;
    const [locating, setLocating] = useState(false);
    const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: getCategories, staleTime: 60 * 60 * 1000 });
    const around = criteria.lat != null;
    const radius = criteria.radius ?? 10;

    const nearMe = async () => {
        if (around) return change(NO_POINT);
        setLocating(true);
        try {
            const { lat, lng } = await currentPosition();
            change({ lat: Number(lat.toFixed(4)), lon: Number(lng.toFixed(4)), radius: 10, city: undefined });
        } catch {
            toast.error(t('locationRefused'));
        } finally {
            setLocating(false);
        }
    };

    return (
        <div className="space-y-3">
            <SearchBox
                q={criteria.q}
                city={criteria.city}
                onSearch={({ q, city }) => change(city ? { q, city, ...NO_POINT } : { q, city })}
            />
            <div className="flex flex-wrap items-center gap-2">
                <div className="w-full sm:w-60">
                    <Select aria-label={t('category')} value={criteria.category ?? ''} onChange={(e) => change({ category: e.target.value || undefined })} className="text-foreground">
                        <option value="">{t('allCategories')}</option>
                        {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
                    </Select>
                </div>
                <Toggle icon={ShoppingBag} active={!!criteria.online} onClick={() => change({ online: !criteria.online })}>{t('online')}</Toggle>
                <Toggle icon={BadgeCheck} active={!!criteria.verified} onClick={() => change({ verified: !criteria.verified })}>{t('verified')}</Toggle>
                <Toggle icon={around ? X : LocateFixed} active={around} disabled={locating} onClick={nearMe}>{t(around ? 'aroundPoint' : 'nearMe')}</Toggle>
                {around && (
                    <div className="w-28">
                        <Select aria-label={t('radius')} value={radius} onChange={(e) => change({ radius: Number(e.target.value) })}>
                            {Array.from(new Set([...RADII, radius])).sort((a, b) => a - b).map((km) => <option key={km} value={km}>{t('km', { count: km })}</option>)}
                        </Select>
                    </div>
                )}
                <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
                    {view === 'list' && (
                        <div className="flex-1 sm:w-44">
                            <Select aria-label={t('sort')} value={criteria.sort ?? ''} onChange={(e) => change({ sort: e.target.value || undefined })} className="text-foreground">
                                <option value="">{t(around ? 'sorts.nearest' : 'sorts.relevance')}</option>
                                {SORTS.map((sort) => <option key={sort} value={sort}>{t(`sorts.${sort}`)}</option>)}
                            </Select>
                        </div>
                    )}
                    <nav aria-label={t('display')} className="flex rounded-md border bg-muted p-0.5">
                        {([['list', '/search', List], ['map', '/map', Map]] as const).map(([name, path, Icon]) => (
                            <Link
                                key={name}
                                href={`${path}${query}`}
                                aria-current={view === name ? 'page' : undefined}
                                className={cn('flex h-9 items-center gap-1.5 rounded px-3 text-sm font-medium', view === name ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground')}
                            >
                                <Icon className="h-4 w-4" aria-hidden /> {t(name)}
                            </Link>
                        ))}
                    </nav>
                </div>
            </div>
        </div>
    );
}
