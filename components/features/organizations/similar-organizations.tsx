'use client';

import { useTranslations } from 'next-intl';
import type { OrganizationSummary } from '@/lib/api/public';
import { BusinessCard } from './business-card';

export function SimilarOrganizations({ organizations }: { organizations: OrganizationSummary[] }) {
    const t = useTranslations('business');
    if (organizations.length === 0) return null;
    return (
        <section className="space-y-4 pt-6">
            <h2 className="text-xl font-semibold">{t('similar')}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {organizations.map((organization) => <BusinessCard key={organization.id} organization={organization} />)}
            </div>
        </section>
    );
}
