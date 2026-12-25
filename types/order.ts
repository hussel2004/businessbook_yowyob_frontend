import type { OrderKind } from './activity';

export type OrderStatus =
    | 'PROCESSING'
    | 'PENDING'
    | 'QUOTED'
    | 'ACCEPTED'
    | 'COMPLETED'
    | 'REJECTED'
    | 'CANCELLED'
    | 'FAILED';

/** Ce que la personne qui regarde peut faire maintenant ; décidé par le serveur. */
export type OrderAction = 'ACCEPT' | 'REJECT' | 'QUOTE' | 'ACCEPT_QUOTE' | 'COMPLETE' | 'CANCEL';

/** Une demande faite à une entreprise : commande, réservation ou devis. */
export interface Order {
    id: string;
    reference: string;
    viewer: 'CUSTOMER' | 'BUSINESS';
    kind: OrderKind;
    status: OrderStatus;
    actions: OrderAction[];
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
    organizationLogoUrl: string | null;
    agencyId: string | null;
    agencyName: string | null;
    serviceId: string | null;
    serviceName: string | null;
    durationMinutes: number | null;
    quantity: number;
    unitPrice: number | null;
    amountBeforeDiscount: number | null;
    discountPercent: number | null;
    amount: number | null;
    currency: string | null;
    slotStart: string | null;
    slotEnd: string | null;
    customerName: string;
    customerPhone: string;
    note: string | null;
    businessMessage: string | null;
    cancelledBy: 'CUSTOMER' | 'BUSINESS' | 'SYSTEM' | null;
    notes: string[];
    /** Vente enregistrée par le kernel Yowyob */
    sentToKernel: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface PlaceOrderInput {
    /** Choisi par le navigateur : renvoyer la même demande ne la double pas */
    id: string;
    kind: OrderKind;
    serviceId?: string;
    quantity: number;
    slot?: string;
    agencyId?: string;
    customerName: string;
    customerPhone: string;
    note?: string;
    /** Prix unitaire affiché ; s'il a changé, la demande est refusée */
    expectedPrice?: number;
}

export interface OrderSummary {
    /** Demandes sans réponse de l'entreprise */
    toHandle: number;
    /** Devis envoyés, en attente du client */
    waiting: number;
    accepted: number;
    bookingsToday: number;
    completedMonth: number;
    amountMonth: number;
}
