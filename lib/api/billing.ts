import { get, post } from './client';
import type { OrganizationAd } from './ads';

/** Le site n'envoie jamais de montant : il choisit une formule, le serveur calcule le prix et l'encaisse par le kernel. */
export type BoostPlanCode = 'MONTHLY' | 'QUARTERLY' | 'YEARLY';
export type AdPlacementCode = 'POPUP' | 'HOME_HERO' | 'HOME_SIDEBAR' | 'SEARCH_SIDEBAR' | 'ORG_DETAIL_SIDEBAR';
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';

export interface BoostPlanOffer {
    plan: BoostPlanCode;
    months: number;
    totalPrice: number;
    discountPercent: number;
    monthlyEquivalent: number;
}

export interface BillingCatalog {
    currency: string;
    boostPlans: BoostPlanOffer[];
    adPlacements: { placement: AdPlacementCode; dailyRate: number; visibilityLevel: number }[];
    adDurations: { days: number; discountPercent: number }[];
}

/** Ordre de paiement créé par le serveur. */
export interface Checkout {
    paymentOrderId: string;
    /** Page de paiement de l'opérateur */
    redirectUrl: string | null;
    status: PaymentStatus;
    amount: number;
    currency: string;
}

export interface BoostSubscription {
    billingCycle: BoostPlanCode;
    status: 'PENDING' | 'ACTIVE' | 'EXPIRED' | 'FAILED' | 'CANCELLED';
    paymentOrderId: string;
    /** Fin de la mise en avant déjà payée ; absente si aucune n'est en cours */
    activeUntil: string | null;
}

export interface AdDraft {
    title: string;
    description?: string;
    imageUrl?: string;
    targetUrl: string;
    placement: AdPlacementCode;
    days: number;
}

export const getBillingCatalog = () => get<BillingCatalog>('/public/billing/catalog');

/** null si l'entreprise n'a jamais acheté de Boost (réponse vide). */
export const getBoostSubscription = async (orgId: string) =>
    (await get<BoostSubscription | ''>(`/organizations/${orgId}/boost`)) || null;

export const checkoutBoost = (orgId: string, plan: BoostPlanCode, payerReference: string) =>
    post<Checkout>(`/organizations/${orgId}/boost/checkout`, { plan, method: 'MOBILE_MONEY', payerReference });

/** Fait relire l'état du paiement par le serveur, qui active le Boost s'il est payé. */
export const confirmBoost = (orgId: string, orderId: string) =>
    post<BoostSubscription>(`/organizations/${orgId}/boost/confirm/${orderId}`);

export const checkoutAd = (orgId: string, draft: AdDraft, payerReference: string) =>
    post<Checkout>(`/organizations/${orgId}/ads/checkout`, { ...draft, method: 'MOBILE_MONEY', payerReference });

export const confirmAd = (orgId: string, orderId: string) =>
    post<OrganizationAd>(`/organizations/${orgId}/ads/confirm/${orderId}`);
