'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { getOrderSummary } from '@/lib/api/orders';
import type { MyOrganization } from '@/lib/hooks/use-my-organizations';
import { BusinessLogo } from './business-logo';

/** Une de mes entreprises, mon rôle et ce qui m'y attend. */
export function MyBusinessCard({ organization }: { organization: MyOrganization }) {
    const t = useTranslations('organizations');
    const tTeam = useTranslations('team');
    const { data: summary } = useQuery({ queryKey: ['order-summary', organization.id], queryFn: () => getOrderSummary(organization.id) });
    const waiting = summary?.toHandle ?? 0;
    return (
        <Link href={`/organizations/${organization.slug}`} className="flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50">
            <BusinessLogo name={organization.longName} url={organization.logoUrl} />
            <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{organization.longName}</span>
                <span className="block truncate text-sm text-muted-foreground">
                    {[tTeam(`role.${organization.viewerRole}`), organization.categoryName, organization.city].filter(Boolean).join(' · ')}
                </span>
                {organization.status?.toLowerCase() === 'suspended'
                    ? <span className="text-sm font-medium text-destructive">{t('suspended')}</span>
                    : waiting > 0 && <span className="text-sm font-medium text-secondary-700 dark:text-secondary-400">{t('toHandle', { count: waiting })}</span>}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>
    );
}
