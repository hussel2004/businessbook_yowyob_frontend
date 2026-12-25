'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { SearchParams } from '@/lib/api/public';

export type SearchCriteria = Omit<SearchParams, 'size' | 'page'> & { page: number };

/** À fusionner dans un changement : une ville et un point s'excluent. */
export const NO_POINT = { lat: undefined, lon: undefined, radius: undefined };

function read(params: URLSearchParams): SearchCriteria {
    const text = (name: string) => params.get(name)?.trim() || undefined;
    const number = (name: string) => {
        const value = Number(text(name) ?? NaN);
        return Number.isFinite(value) ? value : undefined;
    };
    const lat = number('lat'), lon = number('lon');
    return {
        q: text('q'),
        category: text('category'),
        sort: text('sort'),
        online: params.get('online') === 'true' || undefined,
        verified: params.get('verified') === 'true' || undefined,
        page: Math.max(1, Math.trunc(number('page') ?? 1)) - 1,
        ...(lat != null && lon != null ? { lat, lon, radius: number('radius') ?? 10 } : { city: text('city') }),
    };
}

function write({ page, ...criteria }: SearchCriteria): string {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(criteria)) if (value) params.set(name, String(value));
    if (page > 0) params.set('page', String(page + 1));
    const query = params.toString();
    return query && `?${query}`;
}

/** Critères de recherche tenus dans l'adresse : un lien partagé, la liste et la carte donnent les mêmes résultats. */
export function useSearchCriteria() {
    const params = useSearchParams();
    const pathname = usePathname();
    const router = useRouter();
    const criteria = read(new URLSearchParams(params?.toString()));
    return {
        criteria,
        query: write(criteria),
        /** Tout changement ramène à la première page, sauf s'il en choisit une. */
        change: (patch: Partial<SearchCriteria>) =>
            router.push(`${pathname}${write({ ...criteria, page: 0, ...patch })}`, { scroll: 'page' in patch }),
        clear: () => router.push(pathname ?? '/search', { scroll: false }),
    };
}
