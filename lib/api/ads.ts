import { del, get, post, put } from './client';
import type { AdPlacementCode, PaymentStatus } from './billing';

/** Ce qu'un visiteur reçoit d'une publicité. */
export interface PublicAd {
    id: string;
    title: string;
    description?: string | null;
    imageUrl?: string | null;
    targetUrl: string;
}

/** Publicité vue par l'entreprise qui l'a payée. */
export interface OrganizationAd extends PublicAd {
    adType: AdPlacementCode;
    startDate?: string | null;
    endDate?: string | null;
    isActive: boolean;
    paymentStatus?: PaymentStatus | null;
    paymentOrderId?: string | null;
    impressions: number;
    clicks: number;
}

/** Une publicité au hasard parmi celles qui ont payé cet emplacement. Chaque appel compte un affichage. */
export const getAdForSlot = async (slot: AdPlacementCode) =>
    (await get<PublicAd[]>(`/ads/slot/${slot}`, { limit: 1 }))[0] ?? null;

export const countAdClick = (id: string) => post<void>(`/public/ads/${id}/click`);

export const getOrganizationAds = (orgId: string) => get<OrganizationAd[]>(`/organizations/${orgId}/ads`);

export const setAdActive = (orgId: string, adId: string, isActive: boolean) =>
    put<OrganizationAd>(`/organizations/${orgId}/ads/${adId}`, { isActive });

export const deleteAd = (orgId: string, adId: string) => del(`/organizations/${orgId}/ads/${adId}`);
