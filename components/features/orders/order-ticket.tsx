'use client';

import { useTranslations } from 'next-intl';
import { useFormat } from '@/lib/hooks/use-format';
import { cn } from '@/lib/utils/cn';
import type { Order } from '@/types/order';
import { OrderStamp } from './order-status';

function Line({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium">{children}</dd>
        </div>
    );
}

/** Ce qui est demandé, en une ligne : « 2 × Shampoing », « Table ou rendez-vous ». */
export function useOrderTitle() {
    const t = useTranslations('orders');
    return (order: Order) => {
        const name = order.serviceName ?? t(order.kind === 'BOOKING' ? 'openBooking' : 'openQuote');
        return order.quantity > 1 ? `${order.quantity} × ${name}` : name;
    };
}

/**
 * Le bon : le même papier pour le client et pour l'entreprise, avec sa référence, son talon et le tampon de
 * l'état en cours. C'est lui qu'on montre au comptoir.
 */
export function OrderTicket({ order, className }: { order: Order; className?: string }) {
    const t = useTranslations('orders');
    const f = useFormat();
    const title = useOrderTitle()(order);
    const mine = order.viewer === 'CUSTOMER';
    const discounted = !!order.discountPercent && order.amountBeforeDiscount != null;

    return (
        <article className={cn('relative rounded-xl border bg-card text-sm shadow-soft', className)}>
            <header className="flex items-start justify-between gap-4 p-5 pb-4">
                <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{t(`slip.${order.kind}`)}</p>
                    <p className="truncate text-lg font-semibold leading-tight">{mine ? order.organizationName : order.customerName}</p>
                </div>
                <p className="shrink-0 font-mono text-sm font-semibold tracking-wider" title={t('reference')}>{order.reference}</p>
            </header>

            <dl className="space-y-1.5 px-5 pb-5">
                <Line label={t('request')}>{title}</Line>
                {order.slotStart && <Line label={t('when')}>{f.slot(order.slotStart)}</Line>}
                {order.durationMinutes && <Line label={t('duration')}>{f.duration(order.durationMinutes)}</Line>}
                {order.agencyName && <Line label={t('place')}>{order.agencyName}</Line>}
                {!mine && (
                    <Line label={t('phone')}>
                        <a href={`tel:${order.customerPhone.replace(/[^+\d]/g, '')}`} className="text-primary hover:underline">{order.customerPhone}</a>
                    </Line>
                )}
                {discounted && (
                    <>
                        <Line label={t('beforeDiscount')}>{f.money(order.amountBeforeDiscount!, order.currency ?? undefined)}</Line>
                        <Line label={t('discount')}>−{f.number(order.discountPercent!)} %</Line>
                    </>
                )}
            </dl>

            {/* Perforation entre le bon et son talon */}
            <div className="relative" aria-hidden>
                <div className="mx-4 border-t-2 border-dashed" />
                <span className="absolute -left-2 -top-2 h-4 w-4 rounded-full border bg-background [clip-path:inset(0_0_0_50%)]" />
                <span className="absolute -right-2 -top-2 h-4 w-4 rounded-full border bg-background [clip-path:inset(0_50%_0_0)]" />
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                    <p className="text-xs text-muted-foreground">{t(order.kind === 'QUOTE' ? 'quotedAmount' : 'total')}</p>
                    <p className="text-xl font-bold tabular-nums">
                        {order.amount == null ? t('toBeAgreed') : order.amount === 0 ? t('free') : f.money(order.amount, order.currency ?? undefined)}
                    </p>
                    {!!order.amount && <p className="text-xs text-muted-foreground">{t('payOnSite')}</p>}
                </div>
                <OrderStamp order={order} key={order.status} />
            </footer>
        </article>
    );
}
