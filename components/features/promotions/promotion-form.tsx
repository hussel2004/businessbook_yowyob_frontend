'use client';

import { useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input } from '@/components/ui/input';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { activatePromotion, createPromotion, updatePromotion } from '@/lib/api/organization';
import type { Promotion } from '@/lib/api/public';
import { useAction } from '@/lib/hooks/use-action';
import { endOfDay, startOfDay, toDay } from '@/lib/utils/promotion';

const OFFERS = ['percentage', 'fixed_amount', 'buy_x_get_y', 'other'] as const;

interface FormValues {
    title: string;
    description: string;
    offer: (typeof OFFERS)[number];
    value: string;
    promoCode: string;
    start: string;
    end: string;
    maxUses: string;
    termsConditions: string;
    imageUrl: string;
}

interface PromotionFormProps {
    organizationId: string;
    /** Absente pour une nouvelle promotion */
    promo?: Promotion;
    refresh: string[][];
    onClose: () => void;
}

const amount = (text: string) => Number(text.replace(/\s/g, '').replace(',', '.'));

/** Ce que la promotion offre, pendant combien de temps et à quelles conditions. */
export function PromotionForm({ organizationId, promo, refresh, onClose }: PromotionFormProps) {
    const t = useTranslations('promotions');
    const tCommon = useTranslations('common');
    // Une promotion en pause ou en ligne garde son état ; un brouillon peut être publié d'ici
    const isDraft = !promo || promo.status === 'draft';
    const savedId = useRef(promo?.id);
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormValues>({
        defaultValues: {
            title: promo?.title ?? '',
            description: promo?.description ?? '',
            offer: promo ? promo.discountType ?? 'other' : 'percentage',
            value: promo?.discountValue?.toString() ?? '',
            promoCode: promo?.promoCode ?? '',
            start: toDay(promo?.startDate ?? new Date()),
            end: promo ? toDay(promo.endDate) : '',
            maxUses: promo?.maxUses?.toString() ?? '',
            termsConditions: promo?.termsConditions ?? '',
            imageUrl: promo?.imageUrl ?? '',
        },
    });
    const offer = watch('offer');

    const save = useAction(async ({ values: v, publish }: { values: FormValues; publish: boolean }) => {
        const data = {
            title: v.title.trim(),
            description: v.description.trim(),
            discountType: v.offer === 'other' ? '' as const : v.offer,
            discountValue: v.offer === 'percentage' || v.offer === 'fixed_amount' ? amount(v.value) : undefined,
            promoCode: v.promoCode.trim(),
            // Un jour inchangé garde l'heure déjà enregistrée
            startDate: promo && v.start === toDay(promo.startDate) ? promo.startDate : startOfDay(v.start),
            endDate: promo && v.end === toDay(promo.endDate) ? promo.endDate : endOfDay(v.end),
            maxUses: v.maxUses.trim() ? amount(v.maxUses) : 0,
            termsConditions: v.termsConditions.trim(),
            imageUrl: v.imageUrl,
        };
        const saved = savedId.current ? await updatePromotion(savedId.current, data) : await createPromotion(organizationId, data);
        savedId.current = saved.id;
        if (publish) await activatePromotion(saved.id);
    }, {
        refresh,
        done: (_result, { publish }) => t(`done.${publish ? 'published' : isDraft ? 'drafted' : 'saved'}`),
        onDone: onClose,
    });
    const submit = (publish: boolean) => handleSubmit((values) => save.mutate({ values, publish }));
    const saving = (publish: boolean) => save.isPending && save.variables?.publish === publish;

    return (
        <Modal open onOpenChange={onClose} size="lg">
            <form onSubmit={submit(isDraft)} noValidate>
                <ModalHeader><ModalTitle>{t(promo ? 'form.editTitle' : 'form.newTitle')}</ModalTitle></ModalHeader>
                <ModalBody className="space-y-5">
                    <Field id="promo-title" label={t('form.title')} hint={t('form.titleHint')} error={errors.title?.message}>
                        <Input id="promo-title" maxLength={255} error={!!errors.title} {...register('title', { validate: (v) => !!v.trim() || t('form.titleMissing') })} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="promo-offer" label={t('form.offer')}>
                            <Select id="promo-offer" defaultValue={offer} {...register('offer')}>
                                {OFFERS.map((value) => <option key={value} value={value}>{t(`form.offers.${value}`)}</option>)}
                            </Select>
                        </Field>
                        {offer === 'percentage' && (
                            <Field id="promo-value" label={t('form.percent')} error={errors.value?.message}>
                                <Input id="promo-value" inputMode="decimal" error={!!errors.value}
                                    {...register('value', { shouldUnregister: true, validate: (v) => (amount(v) >= 1 && amount(v) <= 100) || t('form.percentInvalid') })} />
                            </Field>
                        )}
                        {offer === 'fixed_amount' && (
                            <Field id="promo-amount" label={t('form.amount')} error={errors.value?.message}>
                                <Input id="promo-amount" inputMode="decimal" error={!!errors.value}
                                    {...register('value', { shouldUnregister: true, validate: (v) => amount(v) > 0 || t('form.amountInvalid') })} />
                            </Field>
                        )}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="promo-start" label={t('form.start')} error={errors.start?.message}>
                            <Input id="promo-start" type="date" error={!!errors.start} {...register('start', { validate: (v) => !!v || t('form.dateMissing') })} />
                        </Field>
                        <Field id="promo-end" label={t('form.end')} error={errors.end?.message}>
                            <Input id="promo-end" type="date" error={!!errors.end} {...register('end', {
                                validate: (v, all) => (!v ? t('form.dateMissing') : v < all.start ? t('form.endInvalid') : v < toDay(new Date()) ? t('form.endPast') : true),
                            })} />
                        </Field>
                    </div>
                    <Field id="promo-description" label={t('form.description')} optional>
                        <Textarea id="promo-description" rows={3} {...register('description')} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="promo-code" label={t('form.code')} optional hint={t('form.codeHint')}>
                            <Input id="promo-code" maxLength={50} className="font-mono" autoCapitalize="characters" {...register('promoCode')} />
                        </Field>
                        <Field id="promo-uses" label={t('form.maxUses')} optional hint={t('form.maxUsesHint')} error={errors.maxUses?.message}>
                            <Input id="promo-uses" inputMode="numeric" error={!!errors.maxUses}
                                {...register('maxUses', { validate: (v) => !v.trim() || (Number.isInteger(amount(v)) && amount(v) > 0) || t('form.maxUsesInvalid') })} />
                        </Field>
                    </div>
                    <Field id="promo-terms" label={t('form.terms')} optional>
                        <Textarea id="promo-terms" rows={2} {...register('termsConditions')} />
                    </Field>
                    <div className="space-y-2">
                        <p className="text-sm font-medium">{t('form.image')} <span className="font-normal text-muted-foreground">({tCommon('optional')})</span></p>
                        <ImageUpload value={watch('imageUrl')} onChange={(url) => setValue('imageUrl', url ?? '')} category="promotions" className="max-w-sm" />
                    </div>
                </ModalBody>
                <ModalFooter className="flex-wrap gap-2">
                    <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                    {isDraft
                        ? (
                            <>
                                <Button type="button" variant="outline" onClick={submit(false)} isLoading={saving(false)} disabled={save.isPending}>{t('saveDraft')}</Button>
                                <Button type="submit" isLoading={saving(true)} disabled={save.isPending}>{t('publish')}</Button>
                            </>
                        )
                        : <Button type="submit" isLoading={save.isPending}>{tCommon('save')}</Button>}
                </ModalFooter>
            </form>
        </Modal>
    );
}
