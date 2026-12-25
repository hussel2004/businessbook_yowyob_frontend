'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { DailyChart } from '@/components/features/analytics/daily-chart';
import { RankedBars } from '@/components/features/analytics/ranked-bars';
import { PageTitle } from '@/components/layout/page-title';
import { EmptyState } from '@/components/ui/empty-state';
import { FilterBar } from '@/components/ui/filter-bar';
import { Skeleton } from '@/components/ui/skeleton';
import { StatTile } from '@/components/ui/stat-tile';
import { getBusinessesBy, getSignups } from '@/lib/api/admin';
import { useAdminStats } from '@/lib/hooks/use-admin-stats';
import { useFormat } from '@/lib/hooks/use-format';
import type { AdminStats } from '@/types/admin';

const TILES = [
    ['accounts', 'totalUsers', '/admin/users'],
    ['newAccounts', 'newUsersThisMonth'],
    ['businessAccounts', 'businessOwners', '/admin/users?filter=business'],
    ['suspendedAccounts', 'suspendedUsers', '/admin/users?filter=suspended'],
    ['businesses', 'totalOrganizations', '/admin/organizations'],
    ['newBusinesses', 'newOrgsThisMonth'],
    ['verified', 'verifiedOrganizations', '/admin/organizations?filter=verified'],
    ['suspendedBusinesses', 'suspendedOrganizations', '/admin/organizations?filter=suspended'],
    ['activities', 'activeActivities'],
    ['orders', 'ordersThisMonth'],
    ['reviews', 'totalReviews'],
    ['promotions', 'activePromotions'],
] as const satisfies readonly (readonly [string, keyof AdminStats, string?])[];

const PERIODS = ['30', '90'] as const;

/** Ce qui attend une décision, puis l'état de la plateforme. */
export default function AdminPage() {
    const t = useTranslations('admin');
    const tCommon = useTranslations('common');
    const tStatistics = useTranslations('statistics');
    const f = useFormat();
    const { data: stats, error, refetch } = useAdminStats();
    const [period, setPeriod] = useState<(typeof PERIODS)[number]>('30');
    const { data: signups } = useQuery({
        queryKey: ['admin', 'signups', period],
        queryFn: () => getSignups(Number(period)),
        placeholderData: keepPreviousData,
    });
    const { data: categories } = useQuery({ queryKey: ['admin', 'by-category'], queryFn: () => getBusinessesBy('categories') });
    const { data: cities } = useQuery({ queryKey: ['admin', 'by-city'], queryFn: () => getBusinessesBy('cities') });
    const value = (key: keyof AdminStats) => (stats ? f.number(stats[key]) : undefined);

    if (error && !stats) return <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />;
    return (
        <div className="space-y-8">
            <PageTitle title={t('title')} description={t('text')} />
            <section className="space-y-3">
                <h2 className="text-lg font-semibold">{t('toHandle')}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                    <StatTile label={t('documentsToCheck')} value={value('pendingVerifications')} href="/admin/verifications" highlight={!!stats?.pendingVerifications} />
                    <StatTile label={t('reportsToRead')} value={value('pendingReports')} href="/admin/reports" highlight={!!stats?.pendingReports} />
                </div>
            </section>
            <section className="space-y-3">
                <h2 className="text-lg font-semibold">{t('platform')}</h2>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {TILES.map(([label, key, href]) => <StatTile key={key} label={t(`stat.${label}`)} value={value(key)} href={href} />)}
                </div>
            </section>
            <section className="space-y-4 rounded-xl border bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-semibold">{t('signups')}</h2>
                    <FilterBar label={tStatistics('period')} value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ value: p, label: tStatistics('lastDays', { count: Number(p) }) }))} />
                </div>
                {!signups ? <Skeleton className="h-72" /> : (
                    <>
                        <DailyChart data={signups} label={t('signups')} series={[{ key: 'value', label: t('stat.accounts') }]} />
                        <details className="text-sm">
                            <summary className="cursor-pointer font-medium">{tStatistics('tableTitle')}</summary>
                            <div className="mt-3 max-h-72 overflow-auto rounded-lg border">
                                <table className="w-full tabular-nums">
                                    <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
                                        <tr><th scope="col" className="p-3 font-medium">{tStatistics('date')}</th><th scope="col" className="p-3 text-right font-medium">{t('stat.accounts')}</th></tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {[...signups].reverse().map((day) => (
                                            <tr key={day.date}><th scope="row" className="p-3 text-left font-normal">{f.day(day.date)}</th><td className="p-3 text-right">{f.number(day.value)}</td></tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </details>
                    </>
                )}
            </section>
            <div className="grid gap-6 lg:grid-cols-2">
                {([['byCategory', categories], ['byCity', cities]] as const).map(([title, items]) => (
                    <section key={title} className="space-y-4 rounded-xl border bg-card p-5">
                        <h2 className="font-semibold">{t(title)}</h2>
                        {items ? <RankedBars empty={t('noBusiness')} items={items.map(({ name, value: count }) => ({ label: name, value: count }))} /> : <Skeleton className="h-40" />}
                    </section>
                ))}
            </div>
        </div>
    );
}
