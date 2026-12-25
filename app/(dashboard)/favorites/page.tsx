'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Heart } from 'lucide-react';
import { BusinessCard } from '@/components/features/organizations/business-card';
import { PageTitle } from '@/components/layout/page-title';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { get } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { OrganizationSummary } from '@/lib/api/public';

export default function FavoritesPage() {
    const t = useTranslations('favorites');
    const tCommon = useTranslations('common');
    const { data: favorites, isPending, isError, refetch } = useQuery({
        queryKey: ['my-favorites'],
        queryFn: () => get<OrganizationSummary[]>(ENDPOINTS.FAVORITES.BASE),
    });
    return (
        <div className="space-y-6">
            <PageTitle title={t('title')} description={t('subtitle')} />
            {isError ? (
                <EmptyState icon="error" title={tCommon('loadError')} action={<Button onClick={() => refetch()}>{tCommon('retry')}</Button>} />
            ) : isPending ? (
                <div className="grid gap-4 lg:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}</div>
            ) : favorites.length === 0 ? (
                <EmptyState icon={Heart} title={t('emptyTitle')} description={t('emptyDescription')} action={<Link href="/search" className={buttonVariants()}>{t('explore')}</Link>} />
            ) : (
                <ul className="grid gap-4 lg:grid-cols-2">
                    {favorites.map((organization) => <li key={organization.id}><BusinessCard organization={organization} /></li>)}
                </ul>
            )}
        </div>
    );
}
