'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { PromotionCard } from '@/components/features/promotions/promotion-card';
import { getFeaturedPromotions } from '@/lib/api/public';
import { HomeSection } from './home-section';

/** Offres en cours. Le bloc disparaît quand il n'y en a pas. */
export function PromotionsSection() {
    const t = useTranslations('home.promotions');
    const { data: promotions } = useQuery({ queryKey: ['promotions', 'featured'], queryFn: () => getFeaturedPromotions(3) });
    if (!promotions?.length) return null;

    return (
        <HomeSection title={t('title')} text={t('text')} link={{ href: '/promotions', label: t('all') }}>
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {promotions.map((promo) => <li key={promo.id}><PromotionCard promo={promo} className="block h-full" /></li>)}
            </ul>
        </HomeSection>
    );
}
