'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';

import { acceptQuote, answerOrder, cancelOrder, sendQuote } from '@/lib/api/orders';
import { errorMessage } from '@/lib/api/client';
import { useFormat } from '@/lib/hooks/use-format';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Order, OrderAction } from '@/types/order';

/** Envoie une action, met à jour le bon affiché et toutes les listes qui en dépendent. */
function useOrderAction() {
    const t = useTranslations('orders');
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ run }: { action: OrderAction; run: () => Promise<Order> }) => run(),
        onSuccess: (order, { action }) => {
            queryClient.setQueryData(['order', order.id], order);
            toast.success(t(`done.${action}`));
        },
        onError: (e, _) => toast.error(errorMessage(e, tCommon('error'))),
        // Même après un refus : quelqu'un d'autre a pu répondre entre-temps
        onSettled: (order) => {
            if (!order) queryClient.invalidateQueries({ queryKey: ['order'] });
            for (const key of ['my-orders', 'received-orders', 'order-summary']) queryClient.invalidateQueries({ queryKey: [key] });
        },
    });
}

export function CustomerActions({ order }: { order: Order }) {
    const t = useTranslations('orders');
    const f = useFormat();
    const [confirming, setConfirming] = useState(false);
    const act = useOrderAction();
    const can = (action: OrderAction) => order.actions.includes(action);

    if (order.status === 'COMPLETED') {
        return <Link href={`/business/${order.organizationSlug}#reviews`} className={buttonVariants({ variant: 'outline' })}>{t('giveReview')}</Link>;
    }
    if (order.actions.length === 0) {
        return order.status === 'PROCESSING' ? null
            : <Link href={`/business/${order.organizationSlug}`} className={buttonVariants({ variant: 'outline' })}>{t('backToBusiness')}</Link>;
    }
    if (confirming) {
        return (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('cancelQuestion')}>
                <p className="w-full text-sm font-medium">{t('cancelQuestion')}</p>
                <Button variant="destructive" isLoading={act.isPending}
                    onClick={() => act.mutate({ action: 'CANCEL', run: () => cancelOrder(order.id) }, { onSettled: () => setConfirming(false) })}>
                    {t('cancelYes')}
                </Button>
                <Button variant="outline" disabled={act.isPending} onClick={() => setConfirming(false)}>{t('cancelNo')}</Button>
            </div>
        );
    }
    return (
        <div className="flex flex-wrap gap-2">
            {can('ACCEPT_QUOTE') && order.amount != null && (
                <Button isLoading={act.isPending} onClick={() => act.mutate({ action: 'ACCEPT_QUOTE', run: () => acceptQuote(order.id, order.amount!) })}>
                    {t('acceptQuote', { amount: f.money(order.amount, order.currency ?? undefined) })}
                </Button>
            )}
            {can('CANCEL') && (
                <Button variant="outline" disabled={act.isPending} onClick={() => setConfirming(true)}>{t(order.status === 'QUOTED' ? 'declineQuote' : 'cancelRequest')}</Button>
            )}
        </div>
    );
}

/** Réponse de l'entreprise : un seul message, facultatif pour accepter et obligatoire pour refuser. */
export function BusinessActions({ order }: { order: Order }) {
    const t = useTranslations('orders');
    const act = useOrderAction();
    const [message, setMessage] = useState('');
    const [amount, setAmount] = useState(order.kind === 'QUOTE' && order.amount != null ? String(order.amount) : '');
    const [problem, setProblem] = useState<'message' | 'amount' | null>(null);
    const can = (action: OrderAction) => order.actions.includes(action);
    if (order.actions.length === 0) return null;

    const answer = (action: OrderAction, status: 'ACCEPTED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED') => {
        const text = message.trim();
        if ((status === 'REJECTED' || status === 'CANCELLED') && !text) return setProblem('message');
        setProblem(null);
        act.mutate({ action, run: () => answerOrder(order.id, status, text || undefined) });
    };
    const quote = () => {
        const value = Number(amount.replace(/\s/g, '').replace(',', '.'));
        if (!(value > 0)) return setProblem('amount');
        setProblem(null);
        act.mutate({ action: 'QUOTE', run: () => sendQuote(order.id, value, message.trim() || undefined) });
    };

    return (
        <div className="space-y-4">
            {can('QUOTE') && (
                <div className="space-y-2">
                    <Label htmlFor="quote-amount">{t('quoteAmount')}</Label>
                    <div className="flex items-center gap-2">
                        <Input id="quote-amount" inputMode="decimal" className="max-w-[12rem] tabular-nums" value={amount}
                            error={problem === 'amount'} onChange={(e) => setAmount(e.target.value)} />
                        <span className="text-sm text-muted-foreground">FCFA</span>
                    </div>
                    {problem === 'amount' && <p className="text-sm text-destructive" role="alert">{t('quoteAmountMissing')}</p>}
                </div>
            )}
            <div className="space-y-2">
                <Label htmlFor="answer-message">{t('messageToCustomer')}</Label>
                <Textarea id="answer-message" rows={2} maxLength={2000} value={message} placeholder={t('messageToCustomerHint')}
                    error={problem === 'message'} onChange={(e) => setMessage(e.target.value)} />
                {problem === 'message' && <p className="text-sm text-destructive" role="alert">{t('reasonMissing')}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
                {can('ACCEPT') && <Button isLoading={act.isPending} onClick={() => answer('ACCEPT', 'ACCEPTED')}>{t(order.kind === 'BOOKING' ? 'confirmBooking' : 'accept')}</Button>}
                {can('QUOTE') && <Button isLoading={act.isPending} onClick={quote}>{t(order.status === 'QUOTED' ? 'changeQuote' : 'sendQuote')}</Button>}
                {can('COMPLETE') && <Button isLoading={act.isPending} onClick={() => answer('COMPLETE', 'COMPLETED')}>{t('complete')}</Button>}
                {can('REJECT') && <Button variant="outline" disabled={act.isPending} onClick={() => answer('REJECT', 'REJECTED')}>{t('reject')}</Button>}
                {can('CANCEL') && <Button variant="outline" disabled={act.isPending} onClick={() => answer('CANCEL', 'CANCELLED')}>{t('cancelRequest')}</Button>}
            </div>
            {can('COMPLETE') && <p className="text-xs text-muted-foreground">{t('completeHint')}</p>}
        </div>
    );
}
