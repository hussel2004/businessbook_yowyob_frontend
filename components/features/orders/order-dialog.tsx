'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Minus, Plus } from 'lucide-react';

import { placeOrder } from '@/lib/api/orders';
import { ApiException, errorMessage } from '@/lib/api/client';
import { getOrganizationAgencies } from '@/lib/api/public';
import { useAuthStore } from '@/lib/auth/auth-store';
import { useFormat } from '@/lib/hooks/use-format';
import { useServicePrice } from '@/lib/hooks/use-service-price';
import { newId } from '@/lib/utils/id';
import { unitPrice } from '@/lib/utils/service-price';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal, ModalBody, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { OrderKind, PublicActivity, Slot } from '@/types/activity';
import type { Order } from '@/types/order';
import type { Service } from '@/types/organization';
import { OrderTicket } from './order-ticket';
import { SlotPicker } from './slot-picker';

/** Même forme que celle vérifiée par le serveur. */
const PHONE = /^\s*\+?\d(?:[ .()-]*\d){7,14}\s*$/;
const PHONE_KEY = 'bb-contact-phone';

const remembered = {
    read: () => { try { return localStorage.getItem(PHONE_KEY) ?? ''; } catch { return ''; } },
    write: (phone: string) => { try { localStorage.setItem(PHONE_KEY, phone); } catch { /* navigation privée */ } },
};

export interface OrderTarget {
    kind: OrderKind;
    /** Absent pour une table ou un devis libre */
    service?: Service;
}

interface OrderDialogProps {
    organization: { id: string; longName: string };
    activity: PublicActivity;
    target: OrderTarget;
    onClose: () => void;
}

interface FormValues {
    customerName: string;
    customerPhone: string;
    note: string;
    agencyId: string;
}

export function OrderDialog({ organization, activity, target, onClose }: OrderDialogProps) {
    const { kind, service } = target;
    const t = useTranslations('orders');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const servicePrice = useServicePrice();
    const queryClient = useQueryClient();
    const user = useAuthStore((s) => s.user);

    const [quantity, setQuantity] = useState(1);
    const [slot, setSlot] = useState<Slot | null>(null);
    const [slotMissing, setSlotMissing] = useState(false);
    // Le même identifiant sert à tous les essais de cette fenêtre : le serveur reconnaît la demande et ne la double pas
    const orderId = useRef(newId());
    const top = useRef<HTMLDivElement>(null);

    const { data: agencies = [] } = useQuery({
        queryKey: ['organization-agencies', organization.id],
        queryFn: () => getOrganizationAgencies(organization.id),
    });

    const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
        defaultValues: {
            customerName: user?.displayName || [user?.firstName, user?.lastName].filter(Boolean).join(' '),
            customerPhone: remembered.read(),
            note: '',
            agencyId: '',
        },
    });

    const unit = service && kind !== 'QUOTE' ? unitPrice(service) : null;
    const maximum = kind === 'BOOKING' ? Math.max(slot?.freePlaces ?? 20, 1) : 1000;

    const place = useMutation({
        mutationFn: (values: FormValues) => placeOrder(organization.id, {
            id: orderId.current,
            kind,
            serviceId: service?.id,
            quantity,
            slot: kind === 'BOOKING' ? slot?.start : undefined,
            agencyId: values.agencyId || undefined,
            customerName: values.customerName.trim(),
            customerPhone: values.customerPhone.trim(),
            note: values.note.trim() || undefined,
            expectedPrice: unit ?? undefined,
        }),
        onSuccess: (order: Order) => {
            remembered.write(order.customerPhone);
            queryClient.invalidateQueries({ queryKey: ['my-orders'] });
        },
        onError: (e) => {
            const code = e instanceof ApiException ? e.code : '';
            if (code.startsWith('CRENEAU')) {
                setSlot(null);
                queryClient.invalidateQueries({ queryKey: ['slots', organization.id] });
            }
            if (['PRIX_MODIFIE', 'OFFER_CHANGED', 'ACTIVITY_CLOSED'].includes(code)) {
                queryClient.invalidateQueries({ queryKey: ['organization'] });
                queryClient.invalidateQueries({ queryKey: ['activity', organization.id] });
            }
        },
    });

    useEffect(() => {
        if (place.error || place.data) top.current?.scrollIntoView?.({ block: 'start' });
    }, [place.error, place.data]);

    const submit = handleSubmit((values) => {
        if (kind === 'BOOKING' && !slot) {
            setSlotMissing(true);
            top.current?.scrollIntoView?.({ block: 'start' });
            return;
        }
        place.mutate(values);
    });

    if (place.data) {
        const waiting = place.data.status === 'PROCESSING';
        return (
            <Modal open onOpenChange={onClose}>
                <ModalHeader>
                    <ModalTitle>{t(waiting ? 'sentLater' : 'sent')}</ModalTitle>
                    <ModalDescription>{t(waiting ? 'sentLaterText' : `sentText.${kind}`, { name: organization.longName })}</ModalDescription>
                </ModalHeader>
                <ModalBody>
                    <OrderTicket order={place.data} />
                </ModalBody>
                <ModalFooter className="gap-2">
                    <Button variant="outline" onClick={onClose}>{tCommon('close')}</Button>
                    <Link href={`/orders?order=${place.data.id}`} className={buttonVariants()}>{t('followRequest')}</Link>
                </ModalFooter>
            </Modal>
        );
    }

    return (
        <Modal open onOpenChange={onClose}>
            <form onSubmit={submit} noValidate>
                <div ref={top} />
                <ModalHeader>
                    <ModalTitle>{t(`dialog.${kind}`)}</ModalTitle>
                    <ModalDescription>
                        {service ? `${service.name} · ${servicePrice(service)}` : organization.longName}
                    </ModalDescription>
                </ModalHeader>

                <ModalBody className="space-y-6">
                    {place.error && (
                        <Alert variant="error">
                            <AlertDescription>{errorMessage(place.error, tCommon('error'))}</AlertDescription>
                        </Alert>
                    )}

                    {kind !== 'QUOTE' && (
                        <div className="flex items-center justify-between gap-4">
                            <span id="quantity-label" className="text-sm font-medium">{t(kind === 'BOOKING' ? 'people' : 'quantity')}</span>
                            <div className="flex items-center gap-1" role="group" aria-labelledby="quantity-label">
                                <Button type="button" variant="outline" size="icon" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)} aria-label={t('less')}>
                                    <Minus className="h-4 w-4" />
                                </Button>
                                <Input
                                    type="number" min={1} max={maximum} value={quantity} aria-labelledby="quantity-label"
                                    onChange={(e) => setQuantity(Math.min(maximum, Math.max(1, Math.trunc(Number(e.target.value)) || 1)))}
                                    className="w-16 text-center tabular-nums"
                                />
                                <Button type="button" variant="outline" size="icon" disabled={quantity >= maximum} onClick={() => setQuantity(quantity + 1)} aria-label={t('more')}>
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}

                    {kind === 'BOOKING' && (
                        <fieldset className="space-y-2">
                            <legend className="text-sm font-medium">{t('chooseSlot')}</legend>
                            <SlotPicker
                                orgId={organization.id}
                                serviceId={service?.id}
                                openDays={activity.openDays}
                                timeZone={activity.timeZone}
                                places={quantity}
                                value={slot}
                                onChange={(s) => { setSlot(s); setSlotMissing(false); }}
                            />
                            {slotMissing && !slot && <p className="text-sm text-destructive" role="alert">{t('slotMissing')}</p>}
                        </fieldset>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="order-note">{t(kind === 'QUOTE' ? 'needLabel' : 'noteLabel')}</Label>
                        <Textarea
                            id="order-note" rows={kind === 'QUOTE' ? 4 : 2} maxLength={2000}
                            placeholder={t(kind === 'QUOTE' ? 'needHint' : 'noteHint')}
                            {...register('note', { validate: (v) => kind !== 'QUOTE' || !!v.trim() || t('needMissing') })}
                        />
                        {errors.note && <p className="text-sm text-destructive" role="alert">{errors.note.message}</p>}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="order-name">{t('yourName')}</Label>
                            <Input id="order-name" autoComplete="name" maxLength={200} error={!!errors.customerName}
                                {...register('customerName', { validate: (v) => !!v.trim() || t('nameMissing') })} />
                            {errors.customerName && <p className="text-sm text-destructive" role="alert">{errors.customerName.message}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="order-phone">{t('yourPhone')}</Label>
                            <Input id="order-phone" type="tel" autoComplete="tel" placeholder="+237 6 99 00 11 22" error={!!errors.customerPhone}
                                {...register('customerPhone', { validate: (v) => PHONE.test(v) || t('phoneInvalid') })} />
                            {errors.customerPhone && <p className="text-sm text-destructive" role="alert">{errors.customerPhone.message}</p>}
                        </div>
                    </div>

                    {agencies.length > 1 && (
                        <div className="space-y-2">
                            <Label htmlFor="order-agency">{t('whichAgency')}</Label>
                            <Select id="order-agency" {...register('agencyId')}>
                                <option value="">{t('anyAgency')}</option>
                                {agencies.map((a) => (
                                    <option key={a.id} value={a.id}>{[a.name, a.address?.city].filter(Boolean).join(', ')}</option>
                                ))}
                            </Select>
                        </div>
                    )}
                </ModalBody>

                <ModalFooter className="items-center gap-4 sm:justify-between">
                    <div className="text-sm">
                        {unit != null ? (
                            <>
                                <p className="text-lg font-bold tabular-nums">{unit === 0 ? t('free') : f.money(unit * quantity)}</p>
                                <p className="text-xs text-muted-foreground">{t(unit === 0 ? 'nothingToPay' : 'payOnSiteHint')}</p>
                            </>
                        ) : (
                            <p className="text-xs text-muted-foreground">{t(kind === 'QUOTE' ? 'quoteHint' : 'priceOnSite')}</p>
                        )}
                    </div>
                    <Button type="submit" isLoading={place.isPending}>
                        {kind === 'BOOKING' && slot ? t('bookAt', { when: f.slot(slot.start) }) : t(`submit.${kind}`)}
                    </Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
