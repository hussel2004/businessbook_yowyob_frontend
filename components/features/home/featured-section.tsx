'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { BusinessCard } from '@/components/features/organizations/business-card';
import { searchOrganizations } from '@/lib/api/public';
import { HomeSection } from './home-section';

/** Les entreprises qui ont acheté un Boost. Le bloc disparaît quand il n'y en a pas. */
export function FeaturedSection() {
    const t = useTranslations('home.featured');
    const { data } = useQuery({ queryKey: ['search', 'featured'], queryFn: () => searchOrganizations({ featured: true, size: 6 }) });
    if (!data?.content.length) return null;

    return (
        <HomeSection title={t('title')} text={t('text')}>
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {data.content.map((organization) => <li key={organization.id}><BusinessCard organization={organization} /></li>)}
            </ul>
        </HomeSection>
    );
}
