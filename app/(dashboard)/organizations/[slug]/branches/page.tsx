'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Clock, MapPin, MapPinOff, Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

import { BranchForm } from '@/components/features/organization/branch-form';
import { OpenBadge, OpeningHoursTable } from '@/components/features/organization/opening-hours';
import { OpeningHoursForm } from '@/components/features/organization/opening-hours-form';
import { PageTitle } from '@/components/layout/page-title';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { errorMessage } from '@/lib/api/client';
import { deleteAgency, getAgencies } from '@/lib/api/organization';
import { myOrganizationsKey, useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import type { Agency } from '@/types/organization';

type Open = { what: 'form' | 'hours' | 'delete'; branch?: Agency };

/** Où trouver l'entreprise, et quand. */
export default function BranchesPage() {
    const t = useTranslations('branches');
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    const orgId = useCurrentOrganization().organization!.id;
    const [open, setOpen] = useState<Open | null>(null);
    const { data: branches, isLoading, error, refetch } = useQuery({ queryKey: ['branches', orgId], queryFn: () => getAgencies(orgId) });

    const refresh = () => {
        for (const queryKey of [['branches', orgId], myOrganizationsKey, ['organization']]) queryClient.invalidateQueries({ queryKey });
    };
    const saved = () => { toast.success(t('saved')); refresh(); };
    const remove = useMutation({
        mutationFn: deleteAgency,
        onSuccess: () => { toast.success(t('deleted')); refresh(); },
        onError: (e) => toast.error(errorMessage(e, tCommon('error'))),
        onSettled: () => setOpen(null),
    });
    const add = <Button onClick={() => setOpen({ what: 'form' })}><Plus className="mr-2 h-4 w-4" aria-hidden /> {t('add')}</Button>;

    return (
        <div className="space-y-6">
            <PageTitle title={t('title')} description={t('text')} action={!!branches?.length && add} />
            {isLoading ? <Skeleton className="h-48 rounded-xl" />
                : error ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                    : !branches?.length ? <EmptyState icon={MapPin} title={t('none')} description={t('noneText')} action={add} /> : (
                        <ul className="grid gap-4 lg:grid-cols-2">
                            {branches.map((branch) => {
                                const { address, openingHours = [] } = branch;
                                return (
                                    <li key={branch.id} className="flex flex-col gap-4 rounded-xl border bg-card p-5 text-sm">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <h2 className="text-base font-semibold">{branch.name}</h2>
                                                {branch.isHeadquarters && <p className="text-xs text-muted-foreground">{t('headquarters')}</p>}
                                                <p className="mt-1 text-muted-foreground">
                                                    {[address?.streetLine1, address?.neighborhood, address?.city].filter(Boolean).join(', ') || t('noAddress')}
                                                </p>
                                            </div>
                                            <OpenBadge hours={openingHours} />
                                        </div>
                                        {(address?.latitude == null || address.longitude == null) && (
                                            <p className="flex items-center gap-2 text-warning-700 dark:text-warning-500"><MapPinOff className="h-4 w-4 shrink-0" aria-hidden /> {t('notOnMap')}</p>
                                        )}
                                        {openingHours.length > 0 ? <OpeningHoursTable hours={openingHours} /> : <p className="text-muted-foreground">{t('noHours')}</p>}
                                        <div className="mt-auto flex flex-wrap gap-1 border-t pt-3">
                                            <Button variant="ghost" size="sm" onClick={() => setOpen({ what: 'hours', branch })}><Clock className="mr-2 h-4 w-4" aria-hidden /> {t('hours')}</Button>
                                            <Button variant="ghost" size="sm" onClick={() => setOpen({ what: 'form', branch })}><Pencil className="mr-2 h-4 w-4" aria-hidden /> {tCommon('edit')}</Button>
                                            <Button variant="ghost" size="sm" className="ml-auto text-destructive" onClick={() => setOpen({ what: 'delete', branch })}><Trash2 className="mr-2 h-4 w-4" aria-hidden /> {tCommon('delete')}</Button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}

            {open?.what === 'form' && <BranchForm organizationId={orgId} branch={open.branch} isFirst={!branches?.length} onSaved={saved} onClose={() => setOpen(null)} />}
            {open?.what === 'hours' && open.branch && <OpeningHoursForm branch={open.branch} onSaved={saved} onClose={() => setOpen(null)} />}
            {open?.what === 'delete' && open.branch && (
                <ConfirmDialog
                    title={t('deleteQuestion', { name: open.branch.name ?? '' })}
                    text={t('deleteText')}
                    confirmLabel={tCommon('delete')}
                    isLoading={remove.isPending}
                    onConfirm={() => remove.mutate(open.branch!.id)}
                    onClose={() => setOpen(null)}
                />
            )}
        </div>
    );
}
