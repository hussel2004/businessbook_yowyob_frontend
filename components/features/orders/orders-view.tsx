'use client';

import { useTranslations } from 'next-intl';
import { ListDetail } from '@/components/layout/list-detail';
import { useFormat } from '@/lib/hooks/use-format';
import { useSelectedParam } from '@/lib/hooks/use-selected-param';
import { cn } from '@/lib/utils/cn';
import type { Order } from '@/types/order';
import { KIND_ICON, OrderStatusBadge } from './order-status';
import { useOrderTitle } from './order-ticket';
import { OrderDetails } from './order-details';

/** Une demande dans une liste. */
export function OrderRow({ order, selected, onSelect }: { order: Order; selected?: boolean; onSelect: () => void }) {
    const f = useFormat();
    const t = useTranslations('orders');
    const title = useOrderTitle()(order);
    const Icon = KIND_ICON[order.kind];
    return (
        <li>
            <button
                type="button"
                onClick={onSelect}
                aria-current={selected || undefined}
                className={cn(
                    'flex w-full items-start gap-3 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary/50',
                    selected && 'border-primary ring-1 ring-primary'
                )}
            >
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-label={t(`slip.${order.kind}`)} />
                <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{order.viewer === 'CUSTOMER' ? order.organizationName : order.customerName}</span>
                    <span className="block truncate text-sm text-muted-foreground">{title}</span>
                    <span className="block text-sm">
                        {order.slotStart ? f.slot(order.slotStart) : <span className="text-muted-foreground">{f.ago(order.createdAt)}</span>}
                    </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1 text-sm">
                    <OrderStatusBadge order={order} />
                    {order.amount != null && <span className="font-semibold tabular-nums">{f.money(order.amount, order.currency ?? undefined)}</span>}
                </span>
            </button>
        </li>
    );
}

interface OrdersViewProps {
    orders: Order[];
    /** Au-dessus de la liste : filtres */
    filters?: React.ReactNode;
    /** Sous la liste : pagination */
    footer?: React.ReactNode;
    /** À la place de la liste : chargement, vide */
    placeholder?: React.ReactNode;
}

/** Les demandes et celle qui est ouverte ; une notification mène droit à la bonne. */
export function OrdersView({ orders, filters, footer, placeholder }: OrdersViewProps) {
    const t = useTranslations('orders');
    const [selected, select] = useSelectedParam('order');
    return (
        <ListDetail
            hint={orders.length > 0 && t('chooseOne')}
            detail={selected ? <OrderDetails key={selected} orderId={selected} onBack={() => select(null)} /> : null}
            list={
                <>
                    {filters}
                    {placeholder ?? (
                        <ul className="space-y-3">
                            {orders.map((order) => <OrderRow key={order.id} order={order} selected={order.id === selected} onSelect={() => select(order.id)} />)}
                        </ul>
                    )}
                    {footer}
                </>
            }
        />
    );
}
