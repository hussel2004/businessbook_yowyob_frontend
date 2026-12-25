'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { Megaphone, Pause, Play, Plus, Trash2 } from 'lucide-react';

import { AdForm } from '@/components/features/ads/ad-form';
import { PendingPayment } from '@/components/features/billing/pending-payment';
import { PageTitle } from '@/components/layout/page-title';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { deleteAd, getOrganizationAds, setAdActive, type OrganizationAd } from '@/lib/api/ads';
import { confirmAd, type PaymentStatus } from '@/lib/api/billing';
import { errorMessage } from '@/lib/api/client';
import { getAssetUrl } from '@/lib/api/endpoints';
import { useFormat } from '@/lib/hooks/use-format';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';

type AdState = 'waiting' | 'unpaid' | 'over' | 'running' | 'paused';

const TONE: Record<AdState, BadgeProps['variant']> = { waiting: 'warning', unpaid: 'destructive', over: 'outline', running: 'success', paused: 'outline' };

function adState(ad: OrganizationAd): AdState {
    if (ad.paymentStatus === 'PENDING') return 'waiting';
    if (ad.paymentStatus && ad.paymentStatus !== 'SUCCESS') return 'unpaid';
    if (ad.endDate && new Date(ad.endDate) < new Date()) return 'over';
    return ad.isActive ? 'running' : 'paused';
}

/** Les publicités de l'entreprise, ce qu'elles ont rapporté, et leur paiement. */
export default function AdsPage() {
    const t = useTranslations('ads');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const queryClient = useQueryClient();
    const organization = useCurrentOrganization().organization!;
    const [creating, setCreating] = useState(false);
    const [deleting, setDeleting] = useState<OrganizationAd | null>(null);

    const { data: ads, isPending } = useQuery({
        queryKey: ['organization-ads', organization.id],
        queryFn: () => getOrganizationAds(organization.id),
    });
    const refresh = () => queryClient.invalidateQueries({ queryKey: ['organization-ads', organization.id] });
    const onError = (e: Error) => toast.error(errorMessage(e, tCommon('error')));
    const settled = (status: PaymentStatus) => {
        setCreating(false);
        refresh();
        if (status === 'SUCCESS') toast.success(t('paid'));
    };

    const toggle = useMutation({
        mutationFn: (ad: OrganizationAd) => setAdActive(organization.id, ad.id, !ad.isActive),
        onSuccess: refresh,
        onError,
    });
    const remove = useMutation({
        mutationFn: (ad: OrganizationAd) => deleteAd(organization.id, ad.id),
        onSuccess: () => { refresh(); setDeleting(null); toast.success(t('deleted')); },
        onError,
    });

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('title')}
                description={t('text')}
                action={<Button onClick={() => setCreating(true)}><Plus className="mr-2 h-4 w-4" aria-hidden /> {t('create')}</Button>}
            />
            {isPending ? <Skeleton className="h-40 rounded-xl" />
                : !ads?.length ? (
                    <EmptyState icon={Megaphone} title={t('none')} description={t('noneText')} action={{ label: t('create'), onClick: () => setCreating(true) }} />
                ) : (
                    <ul className="space-y-3">
                        {ads.map((ad) => {
                            const state = adState(ad);
                            return (
                                <li key={ad.id} className="space-y-4 rounded-xl border bg-card p-4">
                                    <div className="flex flex-wrap items-center gap-4">
                                        {ad.imageUrl && (
                                            <span className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-muted">
                                                <Image src={getAssetUrl(ad.imageUrl) ?? ''} alt="" fill className="object-cover" />
                                            </span>
                                        )}
                                        <div className="min-w-0 flex-1 basis-56 text-sm">
                                            <p className="flex flex-wrap items-center gap-2 text-base font-semibold">{ad.title} <Badge variant={TONE[state]}>{t(`state.${state}`)}</Badge></p>
                                            <p className="text-muted-foreground">
                                                {t(`placements.${ad.adType}.name`)}
                                                {state !== 'waiting' && state !== 'unpaid' && ad.startDate && ad.endDate && ` · ${t('period', { from: f.date(ad.startDate), to: f.date(ad.endDate) })}`}
                                            </p>
                                            <p>{t('shown', { count: ad.impressions })} · {t('clicks', { count: ad.clicks })}</p>
                                        </div>
                                        <div className="flex gap-1">
                                            {(state === 'running' || state === 'paused') && (
                                                <Button variant="outline" size="sm" onClick={() => toggle.mutate(ad)} disabled={toggle.isPending}>
                                                    {ad.isActive ? <Pause className="mr-2 h-4 w-4" aria-hidden /> : <Play className="mr-2 h-4 w-4" aria-hidden />}
                                                    {t(ad.isActive ? 'pause' : 'resume')}
                                                </Button>
                                            )}
                                            <Button variant="ghost" size="icon" onClick={() => setDeleting(ad)} aria-label={t('deleteAd', { title: ad.title })}><Trash2 className="h-4 w-4" /></Button>
                                        </div>
                                    </div>
                                    {state === 'waiting' && ad.paymentOrderId && !creating && (
                                        <PendingPayment
                                            check={async () => (await confirmAd(organization.id, ad.paymentOrderId!)).paymentStatus ?? 'PENDING'}
                                            onSettled={settled}
                                        />
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}

            {creating && <AdForm organization={organization} onCreated={refresh} onPaid={() => settled('SUCCESS')} onClose={() => setCreating(false)} />}
            {deleting && (
                <ConfirmDialog
                    title={t('deleteTitle', { title: deleting.title })}
                    text={t(adState(deleting) === 'running' || adState(deleting) === 'paused' ? 'deletePaid' : 'deleteText')}
                    confirmLabel={tCommon('delete')}
                    isLoading={remove.isPending}
                    onConfirm={() => remove.mutate(deleting)}
                    onClose={() => setDeleting(null)}
                />
            )}
        </div>
    );
}
