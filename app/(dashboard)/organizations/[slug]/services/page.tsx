'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';

import { ServiceForm } from '@/components/features/activity/service-form';
import { PageTitle } from '@/components/layout/page-title';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { getActivity } from '@/lib/api/activity';
import { errorMessage } from '@/lib/api/client';
import { getAssetUrl } from '@/lib/api/endpoints';
import { deleteService, getOrganizationServices } from '@/lib/api/organization';
import { useFormat } from '@/lib/hooks/use-format';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import { useServicePrice } from '@/lib/hooks/use-service-price';
import { cn } from '@/lib/utils/cn';
import type { Service } from '@/types/organization';

/** Ce que l'entreprise propose, à quel prix, et comment les clients l'obtiennent. */
export default function ServicesPage() {
    const t = useTranslations('services');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const price = useServicePrice();
    const queryClient = useQueryClient();
    const organization = useCurrentOrganization().organization!;
    const [editing, setEditing] = useState<Service | 'new' | null>(null);
    const [deleting, setDeleting] = useState<Service | null>(null);

    const { data: services, isLoading } = useQuery({
        queryKey: ['organization-services', organization.id],
        queryFn: () => getOrganizationServices(organization.id),
    });
    const { data: activity } = useQuery({ queryKey: ['activity', organization.id], queryFn: () => getActivity(organization.id) });
    const online = !!activity && activity.status !== 'NONE';

    const remove = useMutation({
        mutationFn: (service: Service) => deleteService(service.id),
        onSuccess: () => {
            for (const key of ['organization-services', 'activity', 'managed-activity']) queryClient.invalidateQueries({ queryKey: [key] });
            toast.success(t('deleted'));
            setDeleting(null);
        },
        onError: (e) => toast.error(errorMessage(e, tCommon('error'))),
    });

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('manageTitle')}
                description={t('manageText')}
                action={<Button onClick={() => setEditing('new')}><Plus className="mr-2 h-4 w-4" aria-hidden /> {t('addService')}</Button>}
            />
            {activity && !online && (
                <p className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
                    {t.rich('notOnline', {
                        a: (chunks) => <Link href={`/organizations/${organization.slug}/activity`} className="font-medium text-primary hover:underline">{chunks}</Link>,
                    })}
                </p>
            )}

            {isLoading ? <Skeleton className="h-48 rounded-xl" />
                : !services?.length ? (
                    <EmptyState icon={Tags} title={t('none')} description={t('noneText')} action={{ label: t('addService'), onClick: () => setEditing('new') }} />
                ) : (
                    <ul className="space-y-3">
                        {services.map((service) => {
                            const kind = activity?.services[service.id];
                            return (
                                <li key={service.id} className={cn('flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4', !service.isActive && 'opacity-70')}>
                                    {service.imageUrl && (
                                        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                                            <Image src={getAssetUrl(service.imageUrl) || ''} alt="" fill className="object-cover" />
                                        </span>
                                    )}
                                    <div className="min-w-0 flex-1 basis-48">
                                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                                            {service.name}
                                            {!service.isActive && <Badge variant="outline">{t('hidden')}</Badge>}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            {[price(service), service.durationMinutes && f.duration(service.durationMinutes)].filter(Boolean).join(' · ')}
                                        </p>
                                    </div>
                                    {online && service.isActive && (
                                        <p className="text-sm">
                                            <span className="text-muted-foreground">{t('customerCan')} </span>
                                            <span className="font-medium">{t(`customerAction.${kind ?? 'NONE'}`)}</span>
                                        </p>
                                    )}
                                    <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" onClick={() => setEditing(service)} aria-label={t('editService', { name: service.name })}><Pencil className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" onClick={() => setDeleting(service)} aria-label={t('deleteService', { name: service.name })}><Trash2 className="h-4 w-4" /></Button>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}

            {editing && (
                <ServiceForm
                    organizationId={organization.id}
                    service={editing === 'new' ? undefined : editing}
                    kinds={online ? activity.kinds : []}
                    onClose={() => setEditing(null)}
                />
            )}
            {deleting && (
                <ConfirmDialog
                    title={t('deleteTitle', { name: deleting.name })}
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
