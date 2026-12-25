'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Building2 } from 'lucide-react';

import { MyBusinessCard } from '@/components/features/organizations/my-business-card';
import { OPEN_STATUSES } from '@/components/features/orders/order-status';
import { OrderRow } from '@/components/features/orders/orders-view';
import { PageTitle } from '@/components/layout/page-title';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getMyOrders } from '@/lib/api/orders';
import { useAuthStore } from '@/lib/auth/auth-store';
import { useMyOrganizations } from '@/lib/hooks/use-my-organizations';

/** Accueil personnel : ce que j'ai demandé, et mes entreprises si j'en ai. */
export default function DashboardPage() {
    const t = useTranslations('dashboard');
    const user = useAuthStore((s) => s.user);
    const router = useRouter();
    const { data: organizations, isLoading } = useMyOrganizations();
    const { data: orders, isLoading: ordersLoading } = useQuery({ queryKey: ['my-orders', 1], queryFn: () => getMyOrders(0, 10) });
    const open = orders?.content.filter((order) => OPEN_STATUSES.includes(order.status)).slice(0, 3) ?? [];
    const firstName = user?.firstName || user?.displayName;

    return (
        <div className="space-y-8">
            <PageTitle title={firstName ? t('hello', { name: firstName }) : t('title')} description={t('welcome')} />

            {!!organizations?.length && (
                <section className="space-y-3">
                    <h2 className="text-lg font-semibold">{t('myBusinesses')}</h2>
                    <div className="grid gap-3 md:grid-cols-2">
                        {organizations.slice(0, 4).map((organization) => <MyBusinessCard key={organization.id} organization={organization} />)}
                    </div>
                    {organizations.length > 4 && <Link href="/organizations" className="text-sm font-medium text-primary hover:underline">{t('allBusinesses', { count: organizations.length })}</Link>}
                </section>
            )}

            <section className="space-y-3">
                <h2 className="text-lg font-semibold">{t('openOrders')}</h2>
                {ordersLoading ? <Skeleton className="h-24 rounded-xl" /> : open.length > 0 ? (
                    <>
                        <ul className="space-y-3">
                            {open.map((order) => <OrderRow key={order.id} order={order} onSelect={() => router.push(`/orders?order=${order.id}`)} />)}
                        </ul>
                        <Link href="/orders" className="text-sm font-medium text-primary hover:underline">{t('allOrders')}</Link>
                    </>
                ) : (
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed p-5">
                        <p className="text-sm text-muted-foreground">{t('noOpenOrder')}</p>
                        <Link href="/search" className={buttonVariants({ variant: 'outline' })}>{t('findBusiness')}</Link>
                    </div>
                )}
            </section>

            {!isLoading && organizations?.length === 0 && <AddBusiness />}
        </div>
    );
}

function AddBusiness() {
    const t = useTranslations('dashboard');
    return (
        <section className="flex flex-wrap items-center gap-5 rounded-xl border border-primary/20 bg-primary/5 p-5">
            <Building2 className="h-8 w-8 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0 flex-1 basis-64">
                <h2 className="font-semibold">{t('ownBusiness')}</h2>
                <p className="text-sm text-muted-foreground">{t('ownBusinessText')}</p>
            </div>
            <Link href="/organizations/create" className={buttonVariants()}>{t('addBusiness')}</Link>
        </section>
    );
}
