'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ClipboardList, Store } from 'lucide-react';

import { OrdersView } from '@/components/features/orders/orders-view';
import { PageTitle } from '@/components/layout/page-title';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { FilterBar } from '@/components/ui/filter-bar';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { getActivity } from '@/lib/api/activity';
import { getOrderSummary, getReceivedOrders } from '@/lib/api/orders';
import { useFormat } from '@/lib/hooks/use-format';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import type { OrderStatus } from '@/types/order';

const FILTERS = {
    toHandle: ['PENDING'],
    waiting: ['QUOTED'],
    accepted: ['ACCEPTED'],
    completed: ['COMPLETED'],
    closed: ['REJECTED', 'CANCELLED', 'FAILED'],
} satisfies Record<string, OrderStatus[]>;
type Filter = keyof typeof FILTERS;

/** Demandes des clients, à traiter dans l'ordre. */
export default function ReceivedOrdersPage() {
    return <Suspense><ReceivedOrders /></Suspense>;
}

function ReceivedOrders() {
    const t = useTranslations('orders');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const { organization, canEdit } = useCurrentOrganization();
    const orgId = organization!.id;
    const [filter, setFilter] = useState<Filter>('toHandle');
    const [page, setPage] = useState(1);

    const { data: summary } = useQuery({
        queryKey: ['order-summary', orgId],
        queryFn: () => getOrderSummary(orgId),
        refetchInterval: 60_000,
    });
    const { data: activity } = useQuery({ queryKey: ['activity', orgId], queryFn: () => getActivity(orgId) });
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['received-orders', orgId, filter, page],
        queryFn: () => getReceivedOrders(orgId, {
            status: FILTERS[filter],
            // Les réservations acceptées se lisent comme un agenda
            sort: filter === 'accepted' ? 'slot' : 'recent',
            page: page - 1,
            size: 10,
        }),
        refetchInterval: 30_000,
    });
    const orders = data?.content ?? [];
    const closed = activity?.status === 'NONE';

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('receivedTitle')}
                description={summary && (summary.bookingsToday > 0 || summary.completedMonth > 0)
                    ? t('receivedSummary', { bookings: summary.bookingsToday, done: summary.completedMonth, amount: f.money(summary.amountMonth) })
                    : t('receivedText')}
            />
            {closed && canEdit && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/20 bg-primary/5 p-5">
                    <div>
                        <p className="font-semibold">{t('notOpenTitle')}</p>
                        <p className="text-sm text-muted-foreground">{t('notOpenText')}</p>
                    </div>
                    <Link href={`/organizations/${organization!.slug}/activity`} className={buttonVariants()}>
                        <Store className="mr-2 h-4 w-4" aria-hidden /> {t('openActivity')}
                    </Link>
                </div>
            )}
            <OrdersView
                orders={orders}
                filters={
                    <FilterBar
                        label={t('receivedTitle')}
                        value={filter}
                        onChange={(v) => { setFilter(v); setPage(1); }}
                        options={(Object.keys(FILTERS) as Filter[]).map((value) => ({
                            value,
                            label: t(`filter.${value}`),
                            count: value === 'toHandle' || value === 'waiting' || value === 'accepted' ? summary?.[value] : undefined,
                        }))}
                    />
                }
                placeholder={isLoading ? <Skeleton className="h-48 rounded-xl" />
                    : error ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                        : orders.length === 0 ? <EmptyState icon={ClipboardList} title={t(`empty.${filter}`)} />
                            : undefined}
                footer={!!data && data.totalPages > 1 && <Pagination currentPage={page} totalPages={data.totalPages} onPageChange={setPage} />}
            />
        </div>
    );
}
