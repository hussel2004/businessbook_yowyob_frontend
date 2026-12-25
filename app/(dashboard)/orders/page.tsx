'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ClipboardList } from 'lucide-react';

import { OrdersView } from '@/components/features/orders/orders-view';
import { PageTitle } from '@/components/layout/page-title';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { getMyOrders } from '@/lib/api/orders';

/** Tout ce que la personne a demandé aux entreprises. */
export default function MyOrdersPage() {
    return <Suspense><MyOrders /></Suspense>;
}

function MyOrders() {
    const t = useTranslations('orders');
    const tCommon = useTranslations('common');
    const [page, setPage] = useState(1);
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['my-orders', page],
        queryFn: () => getMyOrders(page - 1, 10),
        refetchInterval: 30_000,
    });
    const orders = data?.content ?? [];

    return (
        <div className="space-y-6">
            <PageTitle title={t('mineTitle')} description={t('mineText')} />
            <OrdersView
                orders={orders}
                placeholder={isLoading ? <Skeleton className="h-48 rounded-xl" />
                    : error ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                        : orders.length === 0 ? (
                            <EmptyState
                                icon={ClipboardList}
                                title={t('mineNone')}
                                description={t('mineNoneText')}
                                action={<Link href="/search" className={buttonVariants()}>{t('findBusiness')}</Link>}
                            />
                        ) : undefined}
                footer={!!data && data.totalPages > 1 && <Pagination currentPage={page} totalPages={data.totalPages} onPageChange={setPage} />}
            />
        </div>
    );
}
