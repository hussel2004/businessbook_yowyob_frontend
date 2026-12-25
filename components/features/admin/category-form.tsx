'use client';

import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input } from '@/components/ui/input';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { saveCategory } from '@/lib/api/admin';
import { useAction } from '@/lib/hooks/use-action';
import type { AdminCategory } from '@/types/admin';

interface FormValues {
    name: string;
    parentId: string;
    description: string;
    imageUrl: string;
    displayOrder: string;
    isActive: boolean;
}

interface CategoryFormProps {
    /** Absente pour une nouvelle catégorie */
    category?: AdminCategory;
    categories: AdminCategory[];
    onClose: () => void;
}

export function CategoryForm({ category, categories, onClose }: CategoryFormProps) {
    const t = useTranslations('admin.categories');
    const tCommon = useTranslations('common');
    // Deux niveaux au plus : une catégorie qui en contient d'autres reste au premier
    const isParent = !!category && categories.some((c) => c.parentId === category.id);
    const roots = categories.filter((c) => !c.parentId && c.id !== category?.id);
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormValues>({
        defaultValues: {
            name: category?.name ?? '',
            parentId: category?.parentId ?? '',
            description: category?.description ?? '',
            imageUrl: category?.imageUrl ?? '',
            displayOrder: String(category?.displayOrder ?? 0),
            isActive: category?.isActive ?? true,
        },
    });
    const save = useAction((v: FormValues) => saveCategory(category?.id, {
        name: v.name.trim(),
        parentId: v.parentId || null,
        description: v.description.trim(),
        imageUrl: v.imageUrl,
        displayOrder: Number(v.displayOrder),
        isActive: v.isActive,
    }), {
        refresh: [['admin', 'categories'], ['categories']],
        done: t(category ? 'done.saved' : 'done.added'),
        onDone: onClose,
    });

    return (
        <Modal open onOpenChange={onClose} size="lg">
            <form onSubmit={handleSubmit((values) => save.mutate(values))} noValidate>
                <ModalHeader><ModalTitle>{category ? t('edit', { name: category.name }) : t('add')}</ModalTitle></ModalHeader>
                <ModalBody className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="category-name" label={t('name')} error={errors.name?.message}>
                            <Input id="category-name" maxLength={100} autoFocus error={!!errors.name} {...register('name', { validate: (v) => !!v.trim() || t('nameMissing') })} />
                        </Field>
                        <Field id="category-parent" label={t('parent')} hint={isParent ? t('isParent') : undefined}>
                            <Select id="category-parent" defaultValue={category?.parentId ?? ''} disabled={isParent} {...register('parentId')}>
                                <option value="">{t('noParent')}</option>
                                {roots.map((root) => <option key={root.id} value={root.id}>{root.name}</option>)}
                            </Select>
                        </Field>
                    </div>
                    <Field id="category-description" label={t('description')} optional>
                        <Textarea id="category-description" rows={2} {...register('description')} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <p className="text-sm font-medium">{t('image')} <span className="font-normal text-muted-foreground">({tCommon('optional')})</span></p>
                            <ImageUpload value={watch('imageUrl')} onChange={(url) => setValue('imageUrl', url ?? '')} category="categories" />
                        </div>
                        <div className="space-y-5">
                            <Field id="category-order" label={t('order')} hint={t('orderHint')} error={errors.displayOrder?.message}>
                                <Input id="category-order" inputMode="numeric" error={!!errors.displayOrder} {...register('displayOrder', { validate: (v) => /^\d{1,4}$/.test(v.trim()) || t('orderInvalid') })} />
                            </Field>
                            <label className="flex items-start gap-3 text-sm">
                                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-primary" {...register('isActive')} />
                                <span><span className="font-medium">{t('visible')}</span><span className="block text-muted-foreground">{t('visibleHint')}</span></span>
                            </label>
                        </div>
                    </div>
                </ModalBody>
                <ModalFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>{tCommon('cancel')}</Button>
                    <Button type="submit" isLoading={save.isPending}>{category ? tCommon('save') : tCommon('add')}</Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
