'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';

import { ContactFields, filledContacts, type ContactValue } from '@/components/features/organization/contact-fields';
import { PageTitle } from '@/components/layout/page-title';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { errorMessage } from '@/lib/api/client';
import { getContacts, updateOrganization } from '@/lib/api/organization';
import { myOrganizationsKey, useCurrentOrganization } from '@/lib/hooks/use-my-organizations';

/** Téléphones, e-mails et réseaux sociaux affichés sur la fiche. */
export default function ContactsPage() {
    const t = useTranslations('contacts');
    const tCommon = useTranslations('common');
    const orgId = useCurrentOrganization().organization!.id;
    const { data, isLoading, error, refetch } = useQuery({ queryKey: ['contacts', orgId], queryFn: () => getContacts(orgId) });
    return (
        <div className="space-y-6">
            <PageTitle title={t('title')} description={t('text')} />
            {isLoading ? <Skeleton className="h-48 max-w-3xl rounded-xl" />
                : error || !data ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                    : <ContactsForm key={data.map((c) => c.id).join()} orgId={orgId} contacts={data} />}
        </div>
    );
}

function ContactsForm({ orgId, contacts }: { orgId: string; contacts: ContactValue[] }) {
    const t = useTranslations('contacts');
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    const [value, setValue] = useState<ContactValue[]>(contacts.length ? contacts : [{ contactType: 'phone', value: '' }]);
    const save = useMutation({
        // La liste envoyée remplace l'ancienne d'un seul coup
        mutationFn: () => updateOrganization(orgId, { contacts: filledContacts(value) }),
        onSuccess: () => {
            toast.success(t('saved'));
            for (const queryKey of [['contacts', orgId], myOrganizationsKey, ['organization']]) queryClient.invalidateQueries({ queryKey });
        },
        onError: (e) => toast.error(errorMessage(e, tCommon('error'))),
    });
    return (
        <form className="max-w-3xl space-y-5 rounded-xl border bg-card p-5" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
            <ContactFields value={value} onChange={setValue} />
            <p className="text-sm text-muted-foreground">{t('firstHint')}</p>
            <Button type="submit" isLoading={save.isPending}>{tCommon('save')}</Button>
        </form>
    );
}
