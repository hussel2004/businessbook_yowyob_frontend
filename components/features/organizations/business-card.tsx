'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { BadgeCheck, ShoppingBag, Star } from 'lucide-react';
import type { AgencySummary, OrganizationSummary } from '@/lib/api/public';
import { useFormat } from '@/lib/hooks/use-format';
import { BusinessLogo } from './business-logo';

/** Note moyenne et nombre d'avis, ou « pas encore d'avis ». */
export function Rating({ of }: { of: Pick<OrganizationSummary | AgencySummary, 'averageRating' | 'reviewCount'> }) {
    const t = useTranslations('search');
    const { rating } = useFormat();
    if (!of.reviewCount || of.averageRating == null) return <span className="text-muted-foreground">{t('noReviews')}</span>;
    return (
        <span className="flex items-center gap-1">
            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" aria-hidden />
            <span className="font-medium tabular-nums">{rating(of.averageRating)}</span>
            <span className="text-muted-foreground">{t('reviews', { count: of.reviewCount })}</span>
        </span>
    );
}

export function OnlineTag() {
    const t = useTranslations('search');
    return (
        <span className="flex items-center gap-1 font-medium text-secondary-700 dark:text-secondary-400">
            <ShoppingBag className="h-4 w-4" aria-hidden /> {t('online')}
        </span>
    );
}

/** Une entreprise dans une liste : la même carte partout sur le site. */
export function BusinessCard({ organization }: { organization: OrganizationSummary }) {
    const t = useTranslations('search');
    return (
        <Link href={`/business/${organization.slug}`} className="group flex h-full gap-4 rounded-xl border bg-card p-4 transition-shadow hover:shadow-soft">
            <BusinessLogo name={organization.longName} url={organization.logoUrl} className="h-16 w-16" />
            <span className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                <span className="flex items-center gap-1.5">
                    <span className="truncate text-base font-semibold group-hover:text-primary">{organization.longName}</span>
                    {organization.isVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-primary" role="img" aria-label={t('verifiedBusiness')} />}
                    {organization.isFeatured && <span className="ml-auto shrink-0 rounded border px-1.5 text-xs text-muted-foreground">{t('featured')}</span>}
                </span>
                <span className="truncate text-muted-foreground">{[organization.categoryName, organization.city].filter(Boolean).join(' · ')}</span>
                {organization.tagline && <span className="line-clamp-2">{organization.tagline}</span>}
                <span className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
                    <Rating of={organization} />
                    {organization.acceptsOrders && <OnlineTag />}
                </span>
            </span>
        </Link>
    );
}
