'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Download } from 'lucide-react';

import { DailyChart } from '@/components/features/analytics/daily-chart';
import { RankedBars } from '@/components/features/analytics/ranked-bars';
import { PageTitle } from '@/components/layout/page-title';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { FilterBar } from '@/components/ui/filter-bar';
import { Skeleton } from '@/components/ui/skeleton';
import { StatTile } from '@/components/ui/stat-tile';
import { getDailyStatistics, getStatistics, lastDays } from '@/lib/api/analytics';
import { useFormat } from '@/lib/hooks/use-format';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import { cn } from '@/lib/utils/cn';
import { downloadCsv } from '@/lib/utils/csv';
import type { StatisticsDay } from '@/types/analytics';

const PERIODS = ['7', '30', '90'] as const;
const COLUMNS = ['views', 'uniqueViews', 'searchAppearances', 'clicksPhone', 'clicksWhatsapp', 'clicksEmail', 'clicksWebsite', 'clicksDirections', 'favoritesAdded', 'shares'] as const satisfies readonly (keyof StatisticsDay)[];

const emptyDay = (date: string): StatisticsDay => ({
    date, views: 0, uniqueViews: 0, clicksPhone: 0, clicksWhatsapp: 0, clicksEmail: 0, clicksWebsite: 0, clicksDirections: 0, searchAppearances: 0, favoritesAdded: 0, shares: 0,
});

/** Audience de la fiche : combien de visites, et ce que les visiteurs font ensuite. */
export default function StatisticsPage() {
    const t = useTranslations('statistics');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const organization = useCurrentOrganization().organization!;
    const [period, setPeriod] = useState<(typeof PERIODS)[number]>('30');
    const days = Number(period);
    const { data, error, refetch, isPlaceholderData } = useQuery({
        queryKey: ['statistics', organization.id, days, 'daily'],
        queryFn: async () => {
            const [summary, daily] = await Promise.all([getStatistics(organization.id, days), getDailyStatistics(organization.id, days)]);
            // Un jour sans visite doit se voir comme un zéro, pas disparaître de la courbe
            return { summary, daily: lastDays(days).map((date) => daily.find((d) => d.date === date) ?? emptyDay(date)) };
        },
        placeholderData: keepPreviousData,
    });

    const exportCsv = () => data && downloadCsv(
        `${organization.slug}-${data.summary.startDate}-${data.summary.endDate}.csv`,
        [[t('date'), ...COLUMNS.map((c) => t(`column.${c}`))], ...data.daily.map((d) => [d.date, ...COLUMNS.map((c) => d[c])])],
    );

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('title')}
                description={t('text')}
                action={<Button variant="outline" disabled={!data} onClick={exportCsv}><Download className="mr-2 h-4 w-4" aria-hidden /> {t('export')}</Button>}
            />
            <FilterBar label={t('period')} value={period} onChange={setPeriod} options={PERIODS.map((value) => ({ value, label: t('lastDays', { count: Number(value) }) }))} />

            {error && !data ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                : !data ? <Skeleton className="h-96 rounded-xl" /> : (
                    <div className={cn('space-y-6 transition-opacity', isPlaceholderData && 'opacity-60')} aria-busy={isPlaceholderData}>
                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <StatTile label={t('views')} value={f.number(data.summary.totalViews)} />
                            <StatTile label={t('visitors')} value={f.number(data.summary.uniqueVisitors)} />
                            <StatTile label={t('searches')} value={f.number(data.summary.totalSearchImpressions)} />
                            <StatTile label={t('contacts')} value={f.number(data.summary.totalClicks)} />
                        </div>
                        <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                            <section className="space-y-4 rounded-xl border bg-card p-5">
                                <h2 className="font-semibold">{t('visitsTitle')}</h2>
                                <DailyChart
                                    data={data.daily}
                                    label={t('visitsTitle')}
                                    series={[{ key: 'views', label: t('column.views') }, { key: 'uniqueViews', label: t('column.uniqueViews') }]}
                                />
                            </section>
                            <section className="space-y-4 rounded-xl border bg-card p-5">
                                <h2 className="font-semibold">{t('actionsTitle')}</h2>
                                <RankedBars
                                    empty={t('noAction')}
                                    items={[
                                        { label: t('column.clicksPhone'), value: data.summary.phoneClicks },
                                        { label: t('column.clicksWhatsapp'), value: data.summary.whatsappClicks },
                                        { label: t('column.clicksEmail'), value: data.summary.emailClicks },
                                        { label: t('column.clicksWebsite'), value: data.summary.websiteClicks },
                                        { label: t('column.clicksDirections'), value: data.summary.directionsClicks },
                                        { label: t('column.favoritesAdded'), value: data.summary.favorites },
                                        { label: t('column.shares'), value: data.summary.shares },
                                    ]}
                                />
                            </section>
                        </div>
                        <details className="rounded-xl border bg-card">
                            <summary className="cursor-pointer p-5 font-semibold">{t('tableTitle')}</summary>
                            <div className="max-h-96 overflow-auto border-t">
                                <table className="w-full min-w-[56rem] text-right text-sm tabular-nums">
                                    <thead className="sticky top-0 bg-card text-xs text-muted-foreground">
                                        <tr>
                                            <th scope="col" className="p-3 text-left font-medium">{t('date')}</th>
                                            {COLUMNS.map((c) => <th key={c} scope="col" className="p-3 font-medium">{t(`column.${c}`)}</th>)}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {[...data.daily].reverse().map((day) => (
                                            <tr key={day.date}>
                                                <th scope="row" className="whitespace-nowrap p-3 text-left font-normal">{f.day(day.date)}</th>
                                                {COLUMNS.map((c) => <td key={c} className="p-3">{f.number(day[c])}</td>)}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </details>
                    </div>
                )}
        </div>
    );
}
