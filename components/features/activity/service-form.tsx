'use client';

import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';

import { createService, updateService } from '@/lib/api/organization';
import { errorMessage } from '@/lib/api/client';
import { PRICE_UNITS } from '@/lib/hooks/use-service-price';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { OrderKind, OrderMode } from '@/types/activity';
import type { Service } from '@/types/organization';

const PRICE_TYPES = ['fixed', 'range', 'starting_from', 'by_quote', 'free'] as const;

interface FormValues {
    name: string;
    description: string;
    priceType: Service['priceType'];
    priceMin: string;
    priceMax: string;
    priceUnit: string;
    durationMinutes: string;
    orderMode: OrderMode;
    imageUrl: string;
    isActive: boolean;
}

interface ServiceFormProps {
    organizationId: string;
    /** Absent pour un nouveau service */
    service?: Service;
    /** Ce que l'activité en ligne sait prendre ; vide si elle est fermée */
    kinds: OrderKind[];
    onClose: () => void;
}

const amount = (text: string) => (text.trim() === '' ? undefined : Number(text.replace(/\s/g, '').replace(',', '.')));

export function ServiceForm({ organizationId, service, kinds, onClose }: ServiceFormProps) {
    const t = useTranslations('services');
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormValues>({
        defaultValues: {
            name: service?.name ?? '',
            description: service?.description ?? '',
            priceType: service?.priceType ?? 'fixed',
            priceMin: service?.priceMin?.toString() ?? '',
            priceMax: service?.priceMax?.toString() ?? '',
            priceUnit: service?.priceUnit ?? '',
            durationMinutes: service?.durationMinutes?.toString() ?? '',
            orderMode: service?.orderMode ?? 'AUTO',
            imageUrl: service?.imageUrl ?? '',
            isActive: service?.isActive ?? true,
        },
    });
    const priceType = watch('priceType'), orderMode = watch('orderMode');
    const priced = priceType !== 'free' && priceType !== 'by_quote';

    const save = useMutation({
        mutationFn: (v: FormValues) => {
            const data: Partial<Service> = {
                name: v.name.trim(),
                description: v.description.trim(),
                priceType: v.priceType,
                priceMin: priced ? amount(v.priceMin) : undefined,
                priceMax: v.priceType === 'range' ? amount(v.priceMax) : undefined,
                currency: 'XAF',
                priceUnit: v.priceUnit,
                // Zéro efface la durée ; un champ absent la laisserait telle quelle
                durationMinutes: amount(v.durationMinutes) ?? 0,
                orderMode: v.orderMode,
                imageUrl: v.imageUrl,
                isActive: v.isActive,
            };
            return service ? updateService(service.id, data) : createService(organizationId, data);
        },
        onSuccess: () => {
            for (const key of ['organization-services', 'activity', 'managed-activity']) queryClient.invalidateQueries({ queryKey: [key] });
            toast.success(t(service ? 'updated' : 'created'));
            onClose();
        },
    });

    const positive = (v: string) => (amount(v) ?? -1) >= 0 || t('amountInvalid');
    const problem = (name: keyof FormValues) =>
        errors[name] && <p className="text-sm text-destructive" role="alert">{errors[name]?.message}</p>;

    return (
        <Modal open onOpenChange={onClose} size="lg">
            <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
                <ModalHeader><ModalTitle>{t(service ? 'editTitle' : 'newTitle')}</ModalTitle></ModalHeader>
                <ModalBody className="space-y-5">
                    {save.error && <Alert variant="error"><AlertDescription>{errorMessage(save.error, tCommon('error'))}</AlertDescription></Alert>}
                    <div className="space-y-2">
                        <Label htmlFor="service-name">{t('name')}</Label>
                        <Input id="service-name" maxLength={255} error={!!errors.name} {...register('name', { validate: (v) => !!v.trim() || t('nameMissing') })} />
                        {problem('name')}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="service-description">{t('description')}</Label>
                        <Textarea id="service-description" rows={3} {...register('description')} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="service-price-type">{t('priceType')}</Label>
                            <Select id="service-price-type" defaultValue={priceType} {...register('priceType')}>
                                {PRICE_TYPES.map((type) => <option key={type} value={type}>{t(`priceTypes.${type}`)}</option>)}
                            </Select>
                        </div>
                        {priced && (
                            <div className="space-y-2">
                                <Label htmlFor="service-unit">{t('priceUnit')}</Label>
                                <Select id="service-unit" defaultValue="" {...register('priceUnit')}>
                                    <option value="">{t('noUnit')}</option>
                                    {PRICE_UNITS.map((unit) => <option key={unit} value={unit}>{t(`unit.${unit}`)}</option>)}
                                </Select>
                            </div>
                        )}
                    </div>
                    {priced && (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="service-min">{t(priceType === 'fixed' ? 'amount' : 'amountMin')}</Label>
                                <Input id="service-min" inputMode="decimal" error={!!errors.priceMin} {...register('priceMin', { validate: positive })} />
                                {problem('priceMin')}
                            </div>
                            {priceType === 'range' && (
                                <div className="space-y-2">
                                    <Label htmlFor="service-max">{t('amountMax')}</Label>
                                    <Input id="service-max" inputMode="decimal" error={!!errors.priceMax}
                                        {...register('priceMax', { validate: (v, all) => (amount(v) ?? -1) >= (amount(all.priceMin) ?? 0) || t('maxInvalid') })} />
                                    {problem('priceMax')}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="service-duration">{t('duration')}</Label>
                        <Input id="service-duration" inputMode="numeric" className="max-w-[12rem]" error={!!errors.durationMinutes}
                            {...register('durationMinutes', { validate: (v) => !v.trim() || (Number.isInteger(amount(v)) && amount(v)! >= 0 && amount(v)! <= 720) || t('durationInvalid') })} />
                        <p className="text-xs text-muted-foreground">{t('durationHint')}</p>
                        {problem('durationMinutes')}
                    </div>

                    {kinds.length > 0 && (
                        <div className="space-y-2">
                            <Label htmlFor="service-mode">{t('mode')}</Label>
                            <Select id="service-mode" defaultValue={orderMode} {...register('orderMode')}>
                                <option value="AUTO">{t('modes.AUTO')}</option>
                                {kinds.map((kind) => <option key={kind} value={kind}>{t(`modes.${kind}`)}</option>)}
                                <option value="NONE">{t('modes.NONE')}</option>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                {t(orderMode === 'ORDER' && priceType !== 'fixed' && priceType !== 'free' ? 'orderNeedsPrice' : 'modeHint')}
                            </p>
                        </div>
                    )}

                    <div className="space-y-2">
                        <p className="text-sm font-medium">{t('image')}</p>
                        <ImageUpload value={watch('imageUrl')} onChange={(url) => setValue('imageUrl', url || '')} category="services" />
                    </div>
                    <Switch checked={watch('isActive')} onCheckedChange={(on) => setValue('isActive', on)} label={t('visible')} />
                </ModalBody>
                <ModalFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                    <Button type="submit" isLoading={save.isPending}>{tCommon('save')}</Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
