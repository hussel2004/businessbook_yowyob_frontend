'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';

import { AwardsEditor } from '@/components/features/organization/awards-editor';
import { OrganizationForm } from '@/components/features/organization/organization-form';
import { PageTitle } from '@/components/layout/page-title';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { errorMessage } from '@/lib/api/client';
import { deleteOrganization } from '@/lib/api/organization';
import { myOrganizationsKey, useCurrentOrganization } from '@/lib/hooks/use-my-organizations';

export default function EditOrganizationPage() {
    const t = useTranslations('organizationForm');
    const { organization, isOwner } = useCurrentOrganization();
    return (
        <div className="space-y-6">
            <PageTitle title={t('editTitle')} description={t('editText')} />
            <OrganizationForm organization={organization!} onSaved={() => toast.success(t('saved'))} />
            <AwardsEditor organizationId={organization!.id} />
            {isOwner && <DeleteOrganization id={organization!.id} name={organization!.longName} />}
        </div>
    );
}

function DeleteOrganization({ id, name }: { id: string; name: string }) {
    const t = useTranslations('organizationForm');
    const tCommon = useTranslations('common');
    const router = useRouter();
    const queryClient = useQueryClient();
    const [asking, setAsking] = useState(false);
    const remove = useMutation({
        mutationFn: () => deleteOrganization(id),
        onSuccess: () => {
            toast.success(t('deleted'));
            router.push('/organizations');
            queryClient.invalidateQueries({ queryKey: myOrganizationsKey });
        },
        onError: (e) => { setAsking(false); toast.error(errorMessage(e, tCommon('error'))); },
    });
    return (
        <section className="max-w-3xl space-y-4 rounded-xl border border-destructive/30 p-5">
            <div>
                <h2 className="text-lg font-semibold">{t('deleteTitle')}</h2>
                <p className="text-sm text-muted-foreground">{t('deleteText')}</p>
            </div>
            <Button variant="destructive" onClick={() => setAsking(true)}>{t('delete')}</Button>
            {asking && (
                <ConfirmDialog
                    title={t('deleteQuestion', { name })}
                    text={t('deleteConfirm')}
                    confirmLabel={t('delete')}
                    isLoading={remove.isPending}
                    onConfirm={() => remove.mutate()}
                    onClose={() => setAsking(false)}
                />
            )}
        </section>
    );
}
