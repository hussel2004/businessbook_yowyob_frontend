import type { Service } from '@/types/organization';

type Priced = Pick<Service, 'priceType' | 'priceMin' | 'priceMax' | 'currency'>;

/**
 * Prix sans ambiguïté, zéro si c'est gratuit ; null pour une fourchette, un « à partir de » ou un devis.
 * Même règle que le serveur : c'est ce prix que le client accepte en envoyant sa demande.
 */
export function unitPrice({ priceType, priceMin, priceMax, currency }: Priced): number | null {
    if (currency && currency !== 'XAF') return null;
    if (priceType === 'free') return 0;
    const single = priceMin != null && (priceMax == null || priceMax === priceMin);
    return (!priceType || priceType === 'fixed') && single ? priceMin : null;
}
