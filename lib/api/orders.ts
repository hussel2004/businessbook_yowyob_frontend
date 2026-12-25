import { get, post, put } from './client';
import type { PageResponse } from '@/types/api';
import type { OrderKind } from '@/types/activity';
import type { Order, OrderStatus, OrderSummary, PlaceOrderInput } from '@/types/order';

export const placeOrder = (orgId: string, input: PlaceOrderInput) => post<Order>(`/organizations/${orgId}/orders`, input);

export const getOrder = (id: string) => get<Order>(`/orders/${id}`);

// Client

export const getMyOrders = (page = 0, size = 20) => get<PageResponse<Order>>('/orders/mine', { page, size });

export const cancelOrder = (id: string) => post<Order>(`/orders/${id}/cancel`);

export const acceptQuote = (id: string, amount: number) => post<Order>(`/orders/${id}/accept-quote`, { amount });

// Entreprise

export interface ReceivedOrdersFilter {
    status?: OrderStatus[];
    kind?: OrderKind;
    /** slot : par heure de rendez-vous */
    sort?: 'recent' | 'slot';
    page?: number;
    size?: number;
}

export const getReceivedOrders = (orgId: string, { status, ...filter }: ReceivedOrdersFilter = {}) =>
    get<PageResponse<Order>>(`/organizations/${orgId}/orders`, { ...filter, status: status?.join(',') });

export const getOrderSummary = (orgId: string) => get<OrderSummary>(`/organizations/${orgId}/orders/summary`);

export const answerOrder = (id: string, status: 'ACCEPTED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED', message?: string) =>
    put<Order>(`/orders/${id}/status`, { status, message });

export const sendQuote = (id: string, amount: number, message?: string) =>
    put<Order>(`/orders/${id}/quote`, { amount, message });
