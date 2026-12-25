'use client';

import { useTranslations } from 'next-intl';
import { useFormat } from './use-format';
import type { Service } from '@/types/organization';

export const PRICE_UNITS = ['hour', 'day', 'week', 'month', 'project', 'unit', 'person'] as const;

/** Prix d'un service tel qu'on le lit : « à partir de 5 000 FCFA », « Sur devis »… */
export function useServicePrice() {
    const t = useTranslations('services');
    const f = useFormat();
    return ({ priceType, priceMin, priceMax, currency, priceUnit }: Pick<Service, 'priceType' | 'priceMin' | 'priceMax' | 'currency' | 'priceUnit'>) => {
        if (priceType === 'free') return t('price.free');
        if (priceMin == null || priceType === 'by_quote') return t('price.by_quote');
        const min = f.money(priceMin, currency);
        const text = priceMax != null && priceMax !== priceMin && priceType === 'range'
            ? t('price.range', { min: f.number(priceMin), max: f.money(priceMax, currency) })
            : priceType === 'starting_from' ? t('price.starting_from', { min }) : min;
        const unit = PRICE_UNITS.find((u) => u === priceUnit);
        return unit ? `${text} ${t(`unit.${unit}`)}` : text;
    };
}
