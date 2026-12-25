'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, ImagePlus, Images, Pencil, Trash2 } from 'lucide-react';

import { PageTitle } from '@/components/layout/page-title';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/skeleton';
import { errorMessage } from '@/lib/api/client';
import { getAssetUrl } from '@/lib/api/endpoints';
import { deletePhoto, reorderPhotos, updateOrganization, updatePhoto, uploadPhoto } from '@/lib/api/organization';
import { getOrganizationGallery, type MediaItem } from '@/lib/api/public';
import { useAction } from '@/lib/hooks/use-action';
import { myOrganizationsKey, useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import { IMAGE_TYPES, MAX_FILE_SIZE } from '@/lib/utils/files';

/** Photos de la fiche, dans l'ordre choisi par l'entreprise. */
export default function GalleryPage() {
    const t = useTranslations('gallery');
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    const organization = useCurrentOrganization().organization!;
    const picker = useRef<HTMLInputElement>(null);
    const [sending, setSending] = useState<{ current: number; total: number } | null>(null);
    const [captioning, setCaptioning] = useState<{ photo: MediaItem; number: number } | null>(null);
    const [deleting, setDeleting] = useState<MediaItem | null>(null);

    const queryKey = ['organization-gallery', organization.id];
    const refresh = [queryKey, ['organization']];
    const { data: photos = [], isLoading } = useQuery({ queryKey, queryFn: () => getOrganizationGallery(organization.id) });

    /** Une photo à la fois : sur une connexion lente, celles qui sont passées restent acquises. */
    const send = async (files: File[]) => {
        const valid = files.filter((file) => {
            const problem = !IMAGE_TYPES.includes(file.type) ? 'notImage' : file.size > MAX_FILE_SIZE ? 'tooLarge' : null;
            if (problem) toast.error(t(problem, { name: file.name }));
            return !problem;
        });
        let added = 0;
        for (const file of valid) {
            setSending({ current: valid.indexOf(file) + 1, total: valid.length });
            try {
                await uploadPhoto(organization.id, file);
                added++;
            } catch (e) {
                toast.error(`${file.name} : ${errorMessage(e, tCommon('error'))}`);
            }
        }
        setSending(null);
        if (added === 0) return;
        for (const key of refresh) queryClient.invalidateQueries({ queryKey: key });
        toast.success(t('added', { count: added }));
    };

    const reorder = useAction((ids: string[]) => reorderPhotos(organization.id, ids), { refresh });
    const move = (from: number, to: number) => {
        const next = [...photos];
        next.splice(to, 0, ...next.splice(from, 1));
        // L'ordre change tout de suite à l'écran ; en cas d'échec, l'ancien revient
        queryClient.setQueryData(queryKey, next);
        reorder.mutate(next.map((photo) => photo.id), { onError: () => queryClient.setQueryData(queryKey, photos) });
    };
    const setCover = useAction((photo: MediaItem) => updateOrganization(organization.id, { coverImageUrl: photo.fileUrl }), {
        refresh: [myOrganizationsKey, ['organization']], done: t('coverSet'),
    });
    const remove = useAction((photo: MediaItem) => deletePhoto(photo.id), { refresh, done: t('deleted'), onDone: () => setDeleting(null) });

    const pick = () => picker.current?.click();
    return (
        <div className="space-y-6">
            <PageTitle
                title={t('title')}
                description={t('text')}
                action={photos.length > 0 && <Button onClick={pick} disabled={!!sending}><ImagePlus className="mr-2 h-4 w-4" aria-hidden /> {t('add')}</Button>}
            />
            <input
                ref={picker}
                type="file"
                multiple
                hidden
                accept={IMAGE_TYPES.join(',')}
                aria-label={t('add')}
                onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = '';
                    if (files.length > 0) void send(files);
                }}
            />
            {sending && <p role="status" className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">{t('sending', sending)}</p>}

            {isLoading ? <Skeleton className="h-64 rounded-xl" />
                : photos.length === 0 ? !sending && <EmptyState icon={Images} title={t('none')} description={t('noneText')} action={{ label: t('add'), onClick: pick }} />
                    : (
                        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {photos.map((photo, i) => {
                                const number = i + 1;
                                const isCover = organization.coverImageUrl === photo.fileUrl;
                                return (
                                    <li key={photo.id} className="overflow-hidden rounded-xl border bg-card">
                                        <div className="relative aspect-[4/3] bg-muted">
                                            <Image src={getAssetUrl(photo.fileUrl) || ''} alt={photo.caption || t('photo', { number })} fill className="object-cover" />
                                            {isCover && <Badge className="absolute left-3 top-3">{t('cover')}</Badge>}
                                        </div>
                                        <div className="space-y-2 p-3">
                                            <p className={photo.caption ? 'truncate text-sm' : 'text-sm text-muted-foreground'}>{photo.caption || t('noCaption')}</p>
                                            <div className="flex items-center gap-1">
                                                <Button variant="ghost" size="icon" disabled={i === 0 || reorder.isPending} onClick={() => move(i, i - 1)} aria-label={t('moveBefore', { number })}><ArrowLeft className="h-4 w-4" /></Button>
                                                <Button variant="ghost" size="icon" disabled={number === photos.length || reorder.isPending} onClick={() => move(i, i + 1)} aria-label={t('moveAfter', { number })}><ArrowRight className="h-4 w-4" /></Button>
                                                {!isCover && (
                                                    <Button variant="ghost" size="sm" disabled={setCover.isPending} onClick={() => setCover.mutate(photo)}>{t('setCover')}</Button>
                                                )}
                                                <Button variant="ghost" size="icon" className="ml-auto" onClick={() => setCaptioning({ photo, number })} aria-label={t('editCaption', { number })}><Pencil className="h-4 w-4" /></Button>
                                                <Button variant="ghost" size="icon" onClick={() => setDeleting(photo)} aria-label={t('delete', { number })}><Trash2 className="h-4 w-4" /></Button>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}

            {captioning && <CaptionForm {...captioning} refresh={refresh} onClose={() => setCaptioning(null)} />}
            {deleting && (
                <ConfirmDialog
                    title={t('deleteTitle')}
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

function CaptionForm({ photo, number, refresh, onClose }: { photo: MediaItem; number: number; refresh: string[][]; onClose: () => void }) {
    const t = useTranslations('gallery');
    const tCommon = useTranslations('common');
    const [caption, setCaption] = useState(photo.caption ?? '');
    const save = useAction(() => updatePhoto(photo.id, { caption: caption.trim() }), { refresh, done: t('captionSaved'), onDone: onClose });
    return (
        <Modal open onOpenChange={onClose} size="sm">
            <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
                <ModalHeader><ModalTitle>{t('editCaption', { number })}</ModalTitle></ModalHeader>
                <ModalBody>
                    <Field id="photo-caption" label={t('caption')} hint={t('captionHint')}>
                        <Input id="photo-caption" maxLength={255} value={caption} onChange={(e) => setCaption(e.target.value)} />
                    </Field>
                </ModalBody>
                <ModalFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                    <Button type="submit" isLoading={save.isPending}>{tCommon('save')}</Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
