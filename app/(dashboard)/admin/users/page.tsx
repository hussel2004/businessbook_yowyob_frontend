'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { AdminList } from '@/components/features/admin/admin-list';
import { ReasonDialog } from '@/components/features/admin/reason-dialog';
import { PageTitle } from '@/components/layout/page-title';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getAccounts, reactivateAccount, suspendAccount } from '@/lib/api/admin';
import { getAssetUrl } from '@/lib/api/endpoints';
import { useAuthStore } from '@/lib/auth/auth-store';
import { useAction } from '@/lib/hooks/use-action';
import { useFormat } from '@/lib/hooks/use-format';
import type { AdminAccount } from '@/types/admin';

const FILTERS = {
    all: {},
    business: { role: 'BUSINESS_OWNER' },
    visitor: { role: 'VISITOR' },
    suspended: { status: 'SUSPENDED' },
} as const satisfies Record<string, Partial<Parameters<typeof getAccounts>[0]>>;
const FILTER_NAMES = Object.keys(FILTERS) as (keyof typeof FILTERS)[];
const refresh = [['admin']];

/** Comptes de la plateforme. Le mot de passe et la connexion appartiennent au kernel ; ici, on bloque ou non ce que le compte écrit. */
export default function AccountsPage() {
    const t = useTranslations('admin.accounts');
    const f = useFormat();
    const myId = useAuthStore((s) => s.user?.actorId);
    const [suspending, setSuspending] = useState<AdminAccount | null>(null);
    const suspend = useAction(({ id, reason }: { id: string; reason: string }) => suspendAccount(id, reason), {
        refresh, done: t('done.suspended'), onDone: () => setSuspending(null),
    });
    const reactivate = useAction(reactivateAccount, { refresh, done: t('done.reactivated') });
    const name = (account: AdminAccount) => account.name || account.email || t('unnamed');

    return (
        <div className="space-y-6">
            <PageTitle title={t('title')} description={t('text')} />
            <AdminList<AdminAccount, keyof typeof FILTERS>
                name="accounts"
                filterLabel={t('title')}
                filters={FILTER_NAMES.map((value) => ({ value, label: t(`filter.${value}`) }))}
                searchLabel={t('search')}
                fetchPage={({ filter, ...query }) => getAccounts({ ...query, ...FILTERS[filter] })}
                empty={t('none')}
            >
                {(account) => (
                    <div className="flex flex-wrap items-center gap-4">
                        <Avatar src={getAssetUrl(account.avatarUrl)} name={name(account)} />
                        <div className="min-w-0 flex-1 basis-60 text-sm text-muted-foreground">
                            <p className="flex flex-wrap items-center gap-2 text-base font-semibold text-foreground">
                                {name(account)}
                                {account.isSuspended && <Badge variant="destructive">{t('suspended')}</Badge>}
                            </p>
                            {account.name && account.email && <p className="truncate">{account.email}</p>}
                            <p>
                                {[
                                    t(`role.${account.role}`),
                                    account.city,
                                    t('businessCount', { count: account.organizationCount }),
                                    t('reviewCount', { count: account.reviewCount }),
                                    t('since', { date: f.date(account.createdAt) }),
                                ].filter(Boolean).join(' · ')}
                            </p>
                            {account.suspendedAt && (
                                <p className="mt-1 text-destructive">{t('suspendedOn', { date: f.date(account.suspendedAt), reason: account.suspensionReason ?? '' })}</p>
                            )}
                        </div>
                        {account.isSuspended
                            ? <Button size="sm" disabled={reactivate.isPending} onClick={() => reactivate.mutate(account.id)}>{t('reactivate')}</Button>
                            : account.id !== myId && <Button size="sm" variant="outline" onClick={() => setSuspending(account)}>{t('suspend')}</Button>}
                    </div>
                )}
            </AdminList>
            {suspending && (
                <ReasonDialog
                    title={t('suspendTitle', { name: name(suspending) })}
                    text={t('suspendText')}
                    confirmLabel={t('suspend')}
                    isLoading={suspend.isPending}
                    onConfirm={(reason) => suspend.mutate({ id: suspending.id, reason })}
                    onClose={() => setSuspending(null)}
                />
            )}
        </div>
    );
}
