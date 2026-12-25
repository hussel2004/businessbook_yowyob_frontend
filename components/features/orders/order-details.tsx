'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ArrowLeft, MessageCircle } from 'lucide-react';

import { getOrder } from '@/lib/api/orders';
import { errorMessage } from '@/lib/api/client';
import { useFormat } from '@/lib/hooks/use-format';
import { contactUrl } from '@/lib/utils/contacts';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Order } from '@/types/order';
import { BusinessActions, CustomerActions } from './order-actions';
import { OrderTicket } from './order-ticket';

/** Phrase qui dit où en est la demande et ce qui va se passer, du point de vue de la personne qui regarde. */
function useProgress() {
    const t = useTranslations('orders');
    return (order: Order) => {
        const name = order.viewer === 'CUSTOMER' ? order.organizationName : order.customerName;
        const side = order.viewer === 'CUSTOMER' ? 'customer' : 'business';
        if (order.status === 'CANCELLED') return t(`progress.${side}.CANCELLED_${order.cancelledBy ?? 'SYSTEM'}`, { name });
        if (order.status === 'ACCEPTED') return t(`progress.${side}.ACCEPTED_${order.kind}`, { name });
        return t(`progress.${side}.${order.status}`, { name });
    };
}

function Said({ by, children }: { by: string; children: string }) {
    return (
        <div className="rounded-lg bg-muted/60 p-3 text-sm">
            <p className="mb-1 text-xs font-medium text-muted-foreground">{by}</p>
            <p className="whitespace-pre-line">{children}</p>
        </div>
    );
}

export function OrderDetails({ orderId, onBack }: { orderId: string; onBack: () => void }) {
    const t = useTranslations('orders');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const progress = useProgress();
    const { data: order, error } = useQuery({
        queryKey: ['order', orderId],
        queryFn: () => getOrder(orderId),
        refetchInterval: (query) => (query.state.data?.status === 'PROCESSING' ? 5_000 : 30_000),
    });

    const back = (
        <Button variant="ghost" size="sm" onClick={onBack} className="-ml-3 lg:hidden">
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> {t('backToList')}
        </Button>
    );
    if (error && !order) return <div className="space-y-4">{back}<p role="alert" className="text-sm text-muted-foreground">{errorMessage(error, tCommon('loadError'))}</p></div>;
    if (!order) return <div className="space-y-4">{back}<Skeleton className="h-80 rounded-xl" /></div>;

    const mine = order.viewer === 'CUSTOMER';
    return (
        <div className="space-y-4" aria-live="polite">
            {back}
            <OrderTicket order={order} />
            <p className="text-sm">{progress(order)}</p>
            {order.note && <Said by={mine ? t('youSaid') : t('saidBy', { name: order.customerName })}>{order.note}</Said>}
            {order.businessMessage && <Said by={mine ? t('saidBy', { name: order.organizationName }) : t('youSaid')}>{order.businessMessage}</Said>}
            {order.notes.length > 0 && (
                <div className="rounded-lg border border-warning/40 bg-warning-50 p-3 text-sm text-warning-700 dark:bg-warning/10 dark:text-foreground">
                    <p className="mb-1 text-xs font-medium">{t(mine ? 'why' : 'automaticChecks')}</p>
                    <ul className="list-inside list-disc">{order.notes.map((note) => <li key={note}>{note}</li>)}</ul>
                </div>
            )}

            {mine ? <CustomerActions order={order} key={order.updatedAt} /> : <BusinessActions order={order} key={order.updatedAt} />}

            <footer className="space-y-1 border-t pt-4 text-xs text-muted-foreground">
                <p>{t('sentOn', { when: f.moment(order.createdAt) })}</p>
                {!mine && order.status === 'COMPLETED' && order.amount != null && <p>{t(order.sentToKernel ? 'saleRecorded' : 'saleNotRecorded')}</p>}
                {mine ? (
                    <Link href={`/business/${order.organizationSlug}`} className="inline-block font-medium text-primary hover:underline">{t('seeBusiness', { name: order.organizationName })}</Link>
                ) : (
                    <a href={contactUrl('whatsapp', order.customerPhone)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden /> {t('whatsappCustomer')}
                    </a>
                )}
            </footer>
        </div>
    );
}
