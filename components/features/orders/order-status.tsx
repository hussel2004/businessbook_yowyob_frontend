'use client';

import { useTranslations } from 'next-intl';
import { CalendarCheck, FileText, ShoppingBag, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type { OrderKind } from '@/types/activity';
import type { Order, OrderStatus } from '@/types/order';

export const KIND_ICON: Record<OrderKind, LucideIcon> = {
    ORDER: ShoppingBag,
    BOOKING: CalendarCheck,
    QUOTE: FileText,
};

/** Demandes où quelqu'un attend encore quelque chose. */
export const OPEN_STATUSES: OrderStatus[] = ['PROCESSING', 'PENDING', 'QUOTED', 'ACCEPTED'];
export const CLOSED_STATUSES: OrderStatus[] = ['COMPLETED', 'REJECTED', 'CANCELLED', 'FAILED'];

const INK: Record<OrderStatus, string> = {
    PROCESSING: 'text-muted-foreground',
    PENDING: 'text-warning-700 dark:text-warning-500',
    QUOTED: 'text-primary-700 dark:text-primary-300',
    ACCEPTED: 'text-success-700 dark:text-success-500',
    COMPLETED: 'text-success-700 dark:text-success-500',
    REJECTED: 'text-error-700 dark:text-error-500',
    CANCELLED: 'text-muted-foreground',
    FAILED: 'text-error-700 dark:text-error-500',
};

/** Libellé court : une réservation est « confirmée », une commande « acceptée ». */
export function useStatusLabel() {
    const t = useTranslations('orders');
    return ({ kind, status }: Pick<Order, 'kind' | 'status'>) =>
        kind === 'BOOKING' && status === 'ACCEPTED' ? t('status.CONFIRMED') : t(`status.${status}`);
}

/** Pastille pour les listes. */
export function OrderStatusBadge({ order, className }: { order: Pick<Order, 'kind' | 'status'>; className?: string }) {
    const label = useStatusLabel();
    return (
        <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold', INK[order.status], className)}>
            <span className="h-2 w-2 rounded-full bg-current" aria-hidden />
            {label(order)}
        </span>
    );
}

/** Tampon apposé sur le bon, comme au comptoir. */
export function OrderStamp({ order, className }: { order: Pick<Order, 'kind' | 'status'>; className?: string }) {
    const label = useStatusLabel();
    return (
        <span
            className={cn(
                'inline-block -rotate-6 rounded-md border-2 border-current px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-wider outline outline-1 outline-offset-2 outline-current',
                'motion-safe:animate-stamp',
                INK[order.status],
                className
            )}
        >
            {label(order)}
        </span>
    );
}
