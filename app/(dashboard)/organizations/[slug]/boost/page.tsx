'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { Check } from 'lucide-react';

import { CheckoutModal } from '@/components/features/billing/checkout-modal';
import { PendingPayment } from '@/components/features/billing/pending-payment';
import { PageTitle } from '@/components/layout/page-title';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { checkoutBoost, confirmBoost, getBillingCatalog, getBoostSubscription, type BoostPlanOffer, type PaymentStatus } from '@/lib/api/billing';
import { useFormat } from '@/lib/hooks/use-format';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import { cn } from '@/lib/utils/cn';

const EFFECTS = ['search', 'badge', 'home'] as const;

/** Acheter ou renouveler la mise en avant de l'entreprise. */
export default function BoostPage() {
    const t = useTranslations('boost');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const queryClient = useQueryClient();
    const organization = useCurrentOrganization().organization!;
    const [chosen, setChosen] = useState<BoostPlanOffer | null>(null);

    const catalog = useQuery({ queryKey: ['billing-catalog'], queryFn: getBillingCatalog });
    const { data: subscription, isPending } = useQuery({
        queryKey: ['boost-subscription', organization.id],
        queryFn: () => getBoostSubscription(organization.id),
    });
    const activeUntil = subscription?.activeUntil;
    // Accordée par l'administration : distincte de ce qui s'achète ici, les deux durées ne s'additionnent pas
    const { featuredUntil } = organization;
    const offeredUntil = !activeUntil && featuredUntil && new Date(featuredUntil) > new Date() ? featuredUntil : null;

    const refresh = () => queryClient.invalidateQueries({ queryKey: ['boost-subscription', organization.id] });
    const check = async (orderId: string): Promise<PaymentStatus> => {
        const { status } = await confirmBoost(organization.id, orderId);
        return status === 'ACTIVE' || status === 'EXPIRED' ? 'SUCCESS' : status;
    };
    const settled = (status: PaymentStatus) => {
        setChosen(null);
        refresh();
        if (status === 'SUCCESS') toast.success(t('activated'));
    };

    return (
        <div className="space-y-8">
            <PageTitle title={t('title')} description={t('text')} />

            <ul className="space-y-2">
                {EFFECTS.map((effect) => (
                    <li key={effect} className="flex gap-3"><Check className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden /> {t(`effect.${effect}`)}</li>
                ))}
            </ul>

            {isPending ? <Skeleton className="h-20 rounded-xl" /> : (
                <section className={cn('rounded-xl border bg-card p-5', (activeUntil || offeredUntil) && 'border-success')}>
                    <p className="font-semibold">{activeUntil ? t('activeUntil', { date: f.date(activeUntil) }) : offeredUntil ? t('offeredUntil', { date: f.date(offeredUntil) }) : t('inactive')}</p>
                    <p className="text-sm text-muted-foreground">{t(offeredUntil ? 'offeredText' : 'noRenewal')}</p>
                </section>
            )}
            {subscription?.status === 'PENDING' && !chosen && (
                <PendingPayment check={() => check(subscription.paymentOrderId)} onSettled={settled} />
            )}

            <section className="space-y-4">
                <h2 className="text-lg font-semibold">{t(activeUntil ? 'extend' : 'choose')}</h2>
                {catalog.isError ? (
                    <EmptyState icon="error" title={tCommon('loadError')} action={<Button onClick={() => catalog.refetch()}>{tCommon('retry')}</Button>} />
                ) : (
                    <ul className="grid gap-4 md:grid-cols-3">
                        {!catalog.data && [1, 2, 3].map((i) => <li key={i}><Skeleton className="h-44 rounded-xl" /></li>)}
                        {catalog.data?.boostPlans.map((plan) => (
                            <li key={plan.plan} className="flex flex-col gap-1 rounded-xl border bg-card p-5">
                                <h3 className="font-semibold">{t('months', { count: plan.months })}</h3>
                                <p className="text-2xl font-bold tabular-nums">{f.money(plan.totalPrice)}</p>
                                <p className="mb-4 text-sm text-muted-foreground">
                                    {plan.months > 1 ? t('perMonth', { price: f.money(plan.monthlyEquivalent), percent: plan.discountPercent }) : t('noCommitment')}
                                </p>
                                <Button className="mt-auto" variant="outline" onClick={() => setChosen(plan)}>{t('buy', { count: plan.months })}</Button>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {chosen && (
                <CheckoutModal
                    title={t('checkout')}
                    lines={[{ label: t('business'), value: organization.longName }, { label: t('duration'), value: t('months', { count: chosen.months }) }]}
                    total={chosen.totalPrice}
                    note={t(activeUntil ? 'extendNote' : 'noRenewal')}
                    checkout={(phone) => checkoutBoost(organization.id, chosen.plan, phone)}
                    check={check}
                    onPaid={() => settled('SUCCESS')}
                    onClose={() => { setChosen(null); refresh(); }}
                />
            )}
        </div>
    );
}
