'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { Pencil, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Field } from '@/components/ui/field';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input } from '@/components/ui/input';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Textarea } from '@/components/ui/textarea';
import { createAward, deleteAward, updateAward } from '@/lib/api/organization';
import { getOrganizationAwards, type Award } from '@/lib/api/public';
import { useAction } from '@/lib/hooks/use-action';

/** Prix, labels et certifications affichés sur la fiche. */
export function AwardsEditor({ organizationId }: { organizationId: string }) {
    const t = useTranslations('awards');
    const tCommon = useTranslations('common');
    const [editing, setEditing] = useState<Award | 'new' | null>(null);
    const [deleting, setDeleting] = useState<Award | null>(null);
    const queryKey = ['organization-awards', organizationId];
    const refresh = [queryKey, ['organization']];
    const { data: awards = [] } = useQuery({ queryKey, queryFn: () => getOrganizationAwards(organizationId) });
    const remove = useAction((award: Award) => deleteAward(organizationId, award.id), { refresh, done: t('deleted'), onDone: () => setDeleting(null) });

    return (
        <section className="max-w-3xl space-y-4 rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h2 className="text-lg font-semibold">{t('title')}</h2>
                    <p className="text-sm text-muted-foreground">{t('text')}</p>
                </div>
                <Button variant="outline" onClick={() => setEditing('new')}><Plus className="mr-2 h-4 w-4" aria-hidden /> {t('add')}</Button>
            </div>
            {awards.length > 0 && (
                <ul className="divide-y">
                    {awards.map((award) => (
                        <li key={award.id} className="flex items-center gap-2 py-3">
                            <div className="min-w-0 flex-1">
                                <p className="font-medium">{award.name}{award.year ? ` (${award.year})` : ''}</p>
                                {award.description && <p className="line-clamp-2 text-sm text-muted-foreground">{award.description}</p>}
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => setEditing(award)} aria-label={t('edit', { name: award.name })}><Pencil className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" onClick={() => setDeleting(award)} aria-label={t('delete', { name: award.name })}><Trash2 className="h-4 w-4" /></Button>
                        </li>
                    ))}
                </ul>
            )}
            {editing && <AwardForm organizationId={organizationId} award={editing === 'new' ? undefined : editing} refresh={refresh} onClose={() => setEditing(null)} />}
            {deleting && (
                <ConfirmDialog
                    title={t('deleteTitle', { name: deleting.name })}
                    confirmLabel={tCommon('delete')}
                    isLoading={remove.isPending}
                    onConfirm={() => remove.mutate(deleting)}
                    onClose={() => setDeleting(null)}
                />
            )}
        </section>
    );
}

function AwardForm({ organizationId, award, refresh, onClose }: { organizationId: string; award?: Award; refresh: string[][]; onClose: () => void }) {
    const t = useTranslations('awards');
    const tCommon = useTranslations('common');
    const thisYear = new Date().getFullYear();
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        defaultValues: { name: award?.name ?? '', year: award?.year?.toString() ?? '', description: award?.description ?? '', imageUrl: award?.imageUrl ?? '' },
    });
    const save = useAction((v: { name: string; year: string; description: string; imageUrl: string }) => {
        const data = { name: v.name.trim(), year: v.year ? Number(v.year) : undefined, description: v.description.trim() || undefined, imageUrl: v.imageUrl || undefined };
        return award ? updateAward(organizationId, award.id, data) : createAward(organizationId, data);
    }, { refresh, done: t('saved'), onDone: onClose });

    return (
        <Modal open onOpenChange={onClose}>
            <form onSubmit={handleSubmit((values) => save.mutate(values))} noValidate>
                <ModalHeader><ModalTitle>{t(award ? 'editTitle' : 'add')}</ModalTitle></ModalHeader>
                <ModalBody className="space-y-5">
                    <Field id="award-name" label={t('name')} hint={t('nameHint')} error={errors.name?.message}>
                        <Input id="award-name" maxLength={255} error={!!errors.name} {...register('name', { validate: (v) => !!v.trim() || t('nameMissing') })} />
                    </Field>
                    <Field id="award-year" label={t('year')} optional error={errors.year?.message}>
                        <Input id="award-year" inputMode="numeric" className="max-w-[8rem]" error={!!errors.year}
                            {...register('year', { validate: (v) => !v || (/^\d{4}$/.test(v) && Number(v) >= 1900 && Number(v) <= thisYear) || t('yearInvalid', { year: String(thisYear) }) })} />
                    </Field>
                    <Field id="award-description" label={t('description')} optional>
                        <Textarea id="award-description" rows={3} maxLength={2000} {...register('description')} />
                    </Field>
                    <div className="space-y-2">
                        <p className="text-sm font-medium">{t('image')} <span className="font-normal text-muted-foreground">({tCommon('optional')})</span></p>
                        <ImageUpload value={watch('imageUrl')} onChange={(url) => setValue('imageUrl', url ?? '')} category="awards" className="max-w-xs" />
                    </div>
                </ModalBody>
                <ModalFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                    <Button type="submit" isLoading={save.isPending}>{tCommon('save')}</Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
