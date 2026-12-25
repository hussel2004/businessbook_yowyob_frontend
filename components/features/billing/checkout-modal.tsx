'use client';

import { useId, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { errorMessage } from '@/lib/api/client';
import type { Checkout, PaymentStatus } from '@/lib/api/billing';
import { useFormat } from '@/lib/hooks/use-format';
import { PendingPayment } from './pending-payment';

interface CheckoutModalProps {
    title: string;
    lines: { label: string; value: string }[];
    /** Montant affiché ; celui qui est encaissé est calculé par le serveur */
    total: number;
    note?: string;
    checkout: (phone: string) => Promise<Checkout>;
    check: (orderId: string) => Promise<PaymentStatus>;
    onPaid: () => void;
    onClose: () => void;
}

/** Numéro mobile camerounais, avec ou sans indicatif, tel que l'opérateur l'attend ; null s'il est incomplet. */
export function mobileMoneyNumber(phone: string): string | null {
    const digits = phone.replace(/\D/g, '').replace(/^(00)?237(?=6)/, '');
    return /^6\d{8}$/.test(digits) ? digits : null;
}

/** Récapitulatif, numéro Mobile Money, puis attente de la confirmation de l'opérateur. */
export function CheckoutModal({ title, lines, total, note, checkout, check, onPaid, onClose }: CheckoutModalProps) {
    const t = useTranslations('payment');
    const tCommon = useTranslations('common');
    const { money } = useFormat();
    const phoneId = useId();
    const [phone, setPhone] = useState('');
    const [wrongPhone, setWrongPhone] = useState(false);
    const [order, setOrder] = useState<Checkout | null>(null);

    const settle = (status: PaymentStatus) => {
        if (status === 'SUCCESS') return onPaid();
        setOrder(null);
        toast.error(t(status === 'CANCELLED' ? 'cancelled' : 'failed'));
    };
    const start = useMutation({
        mutationFn: checkout,
        onSuccess: (created) => (created.status === 'PENDING' ? setOrder(created) : settle(created.status)),
        onError: (e) => toast.error(errorMessage(e, t('notStarted'))),
    });
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const number = mobileMoneyNumber(phone);
        setWrongPhone(!number);
        if (number) start.mutate(number);
    };

    return (
        <Modal open onOpenChange={onClose}>
            <ModalHeader><ModalTitle>{title}</ModalTitle></ModalHeader>
            <form onSubmit={submit} noValidate>
                <ModalBody className="space-y-6">
                    <dl className="divide-y rounded-lg border text-sm">
                        {lines.map((line) => (
                            <div key={line.label} className="flex justify-between gap-4 px-4 py-3">
                                <dt className="text-muted-foreground">{line.label}</dt>
                                <dd className="text-right font-medium">{line.value}</dd>
                            </div>
                        ))}
                        <div className="flex items-baseline justify-between gap-4 px-4 py-3">
                            <dt className="font-semibold">{tCommon('total')}</dt>
                            <dd className="text-lg font-bold tabular-nums">{money(total)}</dd>
                        </div>
                    </dl>
                    {note && <p className="text-sm text-muted-foreground">{note}</p>}
                    {order ? (
                        <PendingPayment payUrl={order.redirectUrl} check={() => check(order.paymentOrderId)} onSettled={settle} />
                    ) : (
                        <Field id={phoneId} label={t('phone')} hint={t('phoneHint')} error={wrongPhone ? t('phoneInvalid') : undefined}>
                            <Input id={phoneId} type="tel" inputMode="tel" autoComplete="tel" placeholder="6 99 00 11 22" value={phone} onChange={(e) => setPhone(e.target.value)} />
                        </Field>
                    )}
                </ModalBody>
                <ModalFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose}>{tCommon(order ? 'close' : 'cancel')}</Button>
                    {!order && <Button type="submit" isLoading={start.isPending}>{t('pay', { amount: money(total) })}</Button>}
                </ModalFooter>
            </form>
        </Modal>
    );
}
