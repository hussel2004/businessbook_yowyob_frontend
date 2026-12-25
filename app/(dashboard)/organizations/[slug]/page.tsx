'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';

import { managedActivityKey } from '@/components/features/activity/use-activity-change';
import { unreadMessagesKey } from '@/components/features/messages/message-details';
import { OrderRow } from '@/components/features/orders/orders-view';
import { PageTitle } from '@/components/layout/page-title';
import { StatTile } from '@/components/ui/stat-tile';
import { getManagedActivity } from '@/lib/api/activity';
import { getStatistics } from '@/lib/api/analytics';
import { getUnreadMessageCount } from '@/lib/api/inquiries';
import { getOrderSummary, getReceivedOrders } from '@/lib/api/orders';
import { useFormat } from '@/lib/hooks/use-format';
import { useCurrentOrganization, type MyOrganization } from '@/lib/hooks/use-my-organizations';

/** Accueil d'une entreprise : ce qui attend l'équipe aujourd'hui, puis ce qui manque à la fiche. */
export default function BusinessHomePage() {
    const t = useTranslations('businessHome');
    const f = useFormat();
    const router = useRouter();
    const { organization: current, canEdit } = useCurrentOrganization();
    const organization = current!;
    const base = `/organizations/${organization.slug}`;
    const { data: summary } = useQuery({ queryKey: ['order-summary', organization.id], queryFn: () => getOrderSummary(organization.id) });
    const { data: unread } = useQuery({ queryKey: unreadMessagesKey(organization.id), queryFn: () => getUnreadMessageCount(organization.id) });
    const { data: pending } = useQuery({
        queryKey: ['received-orders', organization.id, 'home'],
        queryFn: () => getReceivedOrders(organization.id, { status: ['PENDING'], size: 3 }),
    });

    return (
        <div className="space-y-8">
            <PageTitle title={organization.longName} description={t('text')} />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatTile label={t('toHandle')} value={summary && f.number(summary.toHandle)} href={`${base}/orders`} highlight={!!summary?.toHandle} />
                <StatTile label={t('unread')} value={unread === undefined ? undefined : f.number(unread)} href={`${base}/inquiries`} highlight={!!unread} />
                <StatTile label={t('bookingsToday')} value={summary && f.number(summary.bookingsToday)} href={`${base}/orders`} />
                <StatTile label={t('monthAmount')} value={summary && f.money(summary.amountMonth)} href={`${base}/orders`} />
            </div>

            {!!pending?.content.length && (
                <section className="space-y-3">
                    <h2 className="text-lg font-semibold">{t('pendingTitle')}</h2>
                    <ul className="space-y-3">
                        {pending.content.map((order) => <OrderRow key={order.id} order={order} onSelect={() => router.push(`${base}/orders?order=${order.id}`)} />)}
                    </ul>
                </section>
            )}

            {canEdit && <NextSteps organization={organization} base={base} />}
            {canEdit && <Audience organizationId={organization.id} base={base} />}
        </div>
    );
}

interface Step {
    key: 'branch' | 'logo' | 'description' | 'services' | 'activity' | 'verification';
    href: string;
}

/** Ce qui manque à la fiche ; la section disparaît quand tout est fait. */
function NextSteps({ organization, base }: { organization: MyOrganization; base: string }) {
    const t = useTranslations('businessHome');
    const { data: activity } = useQuery({ queryKey: managedActivityKey(organization.id), queryFn: () => getManagedActivity(organization.id) });
    const candidates: (Step | false)[] = [
        !organization.city && { key: 'branch', href: `${base}/branches` },
        !organization.logoUrl && { key: 'logo', href: `${base}/edit` },
        !organization.description?.trim() && { key: 'description', href: `${base}/edit` },
        activity?.services.length === 0 && { key: 'services', href: `${base}/services` },
        activity?.status === 'NONE' && { key: 'activity', href: `${base}/activity` },
        !organization.isVerified && { key: 'verification', href: `${base}/verification` },
    ];
    const steps = candidates.filter((step): step is Step => !!step);
    if (steps.length === 0) return null;
    return (
        <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t('stepsTitle')}</h2>
            <ul className="divide-y rounded-xl border bg-card">
                {steps.map(({ key, href }) => (
                    <li key={key}>
                        <Link href={href} className="flex items-center gap-4 p-4 transition-colors hover:bg-accent/50">
                            <span className="min-w-0 flex-1">
                                <span className="block font-medium">{t(`steps.${key}`)}</span>
                                <span className="block text-sm text-muted-foreground">{t(`steps.${key}Text`)}</span>
                            </span>
                            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Audience({ organizationId, base }: { organizationId: string; base: string }) {
    const t = useTranslations('businessHome');
    const f = useFormat();
    const { data } = useQuery({ queryKey: ['statistics', organizationId, 30], queryFn: () => getStatistics(organizationId, 30) });
    return (
        <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-lg font-semibold">{t('audienceTitle')}</h2>
                <Link href={`${base}/analytics`} className="text-sm font-medium text-primary hover:underline">{t('audienceMore')}</Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
                <StatTile label={t('views')} value={data && f.number(data.totalViews)} />
                <StatTile label={t('visitors')} value={data && f.number(data.uniqueVisitors)} />
                <StatTile label={t('actions')} value={data && f.number(data.totalClicks)} />
            </div>
        </section>
    );
}
