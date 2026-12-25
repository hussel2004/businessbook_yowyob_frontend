'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Pencil, Plus, Tag, Trash2 } from 'lucide-react';

import { usePromotionTexts } from '@/components/features/promotions/promotion-card';
import { PromotionForm } from '@/components/features/promotions/promotion-form';
import { PageTitle } from '@/components/layout/page-title';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { activatePromotion, countPromotionUse, deletePromotion, pausePromotion } from '@/lib/api/organization';
import { getOrganizationPromotions, type Promotion } from '@/lib/api/public';
import { useAction } from '@/lib/hooks/use-action';
import { useFormat } from '@/lib/hooks/use-format';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import { promotionState, type PromotionState } from '@/lib/utils/promotion';

const BADGE: Record<PromotionState, BadgeProps['variant']> = {
    draft: 'outline', paused: 'outline', scheduled: 'info', running: 'success', usedUp: 'warning', ended: 'outline',
};

/** Promotions de l'entreprise, avec leur état réel et le compte des clients qui en ont profité. */
export default function PromotionsPage() {
    const t = useTranslations('promotions');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const { offer } = usePromotionTexts();
    const organization = useCurrentOrganization().organization!;
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<Promotion | 'new' | null>(null);
    const [deleting, setDeleting] = useState<Promotion | null>(null);

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['organization-promotions', organization.id, page],
        queryFn: () => getOrganizationPromotions(organization.id, page - 1, 10),
    });
    const refresh = [['organization-promotions', organization.id], ['organization'], ['promotions']];
    const activate = useAction((promo: Promotion) => activatePromotion(promo.id), { refresh, done: t('done.published') });
    const pause = useAction((promo: Promotion) => pausePromotion(promo.id), { refresh, done: t('done.paused') });
    const countUse = useAction((promo: Promotion) => countPromotionUse(promo.id), {
        refresh, done: (promo) => t('done.counted', { uses: uses(promo) }),
    });
    const remove = useAction((promo: Promotion) => deletePromotion(promo.id), {
        refresh, done: t('done.deleted'), onDone: () => { setDeleting(null); setPage(1); },
    });
    const uses = ({ currentUses, maxUses }: Promotion) =>
        (maxUses ? t('usesOf', { count: currentUses ?? 0, max: maxUses }) : t('uses', { count: currentUses ?? 0 }));
    const promotions = data?.content ?? [];
    const create = { label: t('create'), onClick: () => setEditing('new') };

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('title')}
                description={t('manageText')}
                action={<Button onClick={create.onClick}><Plus className="mr-2 h-4 w-4" aria-hidden /> {create.label}</Button>}
            />

            {isLoading ? <Skeleton className="h-48 rounded-xl" />
                : error ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                    : promotions.length === 0 ? <EmptyState icon={Tag} title={t('noneYet')} description={t('noneYetText')} action={create} />
                        : (
                            <ul className="space-y-3">
                                {promotions.map((promo) => {
                                    const state = promotionState(promo);
                                    return (
                                        <li key={promo.id} className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
                                            <div className="min-w-0 flex-1 basis-64 space-y-1">
                                                <p className="flex flex-wrap items-center gap-2 font-semibold">
                                                    {promo.title}
                                                    <Badge variant={BADGE[state]}>{t(`state.${state}`)}</Badge>
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    {offer(promo)} · {t('period', { start: f.date(promo.startDate), end: f.date(promo.endDate) })}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    {uses(promo)}
                                                    {promo.promoCode && <> · <span className="font-mono text-foreground">{promo.promoCode}</span></>}
                                                </p>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1">
                                                {state === 'running' && (
                                                    <Button size="sm" disabled={countUse.isPending} onClick={() => countUse.mutate(promo)} title={t('countUseHint')}>{t('countUse')}</Button>
                                                )}
                                                {(state === 'draft' || state === 'paused') && (
                                                    <Button size="sm" disabled={activate.isPending} onClick={() => activate.mutate(promo)}>{t(state === 'draft' ? 'publish' : 'resume')}</Button>
                                                )}
                                                {(state === 'running' || state === 'scheduled') && (
                                                    <Button size="sm" variant="outline" disabled={pause.isPending} onClick={() => pause.mutate(promo)}>{t('pause')}</Button>
                                                )}
                                                <Button variant="ghost" size="icon" onClick={() => setEditing(promo)} aria-label={t('edit', { title: promo.title })}><Pencil className="h-4 w-4" /></Button>
                                                <Button variant="ghost" size="icon" onClick={() => setDeleting(promo)} aria-label={t('delete', { title: promo.title })}><Trash2 className="h-4 w-4" /></Button>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
            {!!data && data.totalPages > 1 && <Pagination currentPage={page} totalPages={data.totalPages} onPageChange={setPage} />}

            {editing && <PromotionForm organizationId={organization.id} promo={editing === 'new' ? undefined : editing} refresh={refresh} onClose={() => setEditing(null)} />}
            {deleting && (
                <ConfirmDialog
                    title={t('deleteTitle', { title: deleting.title })}
                    text={t('deleteText')}
                    confirmLabel={tCommon('delete')}
                    isLoading={remove.isPending}
                    onConfirm={() => remove.mutate(deleting)}
                    onClose={() => setDeleting(null)}
                />
            )}
        </div>
    );
}
