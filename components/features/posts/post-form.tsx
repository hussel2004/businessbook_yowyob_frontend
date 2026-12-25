'use client';

import { useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input } from '@/components/ui/input';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Textarea } from '@/components/ui/textarea';
import { createPost, publishPost, updatePost } from '@/lib/api/organization';
import type { Post } from '@/lib/api/public';
import { useAction } from '@/lib/hooks/use-action';

interface PostFormProps {
    organizationId: string;
    /** Absent pour un nouvel article */
    article?: Post;
    refresh: string[][];
    onClose: () => void;
}

/** Écrire un article, le garder en brouillon ou le publier. */
export function PostForm({ organizationId, article, refresh, onClose }: PostFormProps) {
    const t = useTranslations('posts');
    const tCommon = useTranslations('common');
    const isPublished = article?.status === 'published';
    // Si la publication échoue après l'enregistrement, réessayer ne doit pas créer un second article
    const savedId = useRef(article?.id);
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        defaultValues: {
            title: article?.title ?? '',
            content: article?.content ?? '',
            excerpt: article?.excerpt ?? '',
            coverImageUrl: article?.coverImageUrl ?? '',
        },
    });
    const save = useAction(async ({ publish, ...values }: { publish: boolean; title: string; content: string; excerpt: string; coverImageUrl: string }) => {
        const data = { ...values, title: values.title.trim(), excerpt: values.excerpt.trim() };
        const saved = savedId.current ? await updatePost(savedId.current, data) : await createPost(organizationId, data);
        savedId.current = saved.id;
        if (publish) await publishPost(saved.id);
    }, {
        refresh,
        done: (_result, { publish }) => t(`done.${publish ? 'published' : isPublished ? 'saved' : 'drafted'}`),
        onDone: onClose,
    });
    const submit = (publish: boolean) => handleSubmit((values) => save.mutate({ ...values, publish }));
    const saving = (publish: boolean) => save.isPending && save.variables?.publish === publish;

    return (
        <Modal open onOpenChange={onClose} size="lg">
            <form onSubmit={submit(!isPublished)} noValidate>
                <ModalHeader><ModalTitle>{t(article ? 'form.editTitle' : 'form.newTitle')}</ModalTitle></ModalHeader>
                <ModalBody className="space-y-5">
                    <Field id="post-title" label={t('form.title')} error={errors.title?.message}>
                        <Input id="post-title" maxLength={255} error={!!errors.title} {...register('title', { validate: (v) => !!v.trim() || t('form.titleMissing') })} />
                    </Field>
                    <Field id="post-content" label={t('form.content')} error={errors.content?.message}>
                        <Textarea id="post-content" rows={10} error={!!errors.content} {...register('content', { validate: (v) => !!v.trim() || t('form.contentMissing') })} />
                    </Field>
                    <Field id="post-excerpt" label={t('form.excerpt')} optional hint={t('form.excerptHint')}>
                        <Textarea id="post-excerpt" rows={2} maxLength={300} {...register('excerpt')} />
                    </Field>
                    <div className="space-y-2">
                        <p className="text-sm font-medium">{t('form.image')} <span className="font-normal text-muted-foreground">({tCommon('optional')})</span></p>
                        <ImageUpload value={watch('coverImageUrl')} onChange={(url) => setValue('coverImageUrl', url ?? '')} category="posts" className="max-w-sm" />
                    </div>
                </ModalBody>
                <ModalFooter className="flex-wrap gap-2">
                    <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                    {isPublished
                        ? <Button type="submit" isLoading={save.isPending}>{tCommon('save')}</Button>
                        : (
                            <>
                                <Button type="button" variant="outline" onClick={submit(false)} isLoading={saving(false)} disabled={save.isPending}>{t('saveDraft')}</Button>
                                <Button type="submit" isLoading={saving(true)} disabled={save.isPending}>{t('publish')}</Button>
                            </>
                        )}
                </ModalFooter>
            </form>
        </Modal>
    );
}
