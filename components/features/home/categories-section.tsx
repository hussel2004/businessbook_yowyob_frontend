'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { CategoryCard } from '@/components/features/organizations/category-card';
import { Skeleton } from '@/components/ui/skeleton';
import { getCategories } from '@/lib/api/public';
import { HomeSection } from './home-section';

const SHOWN = 12;

export function CategoriesSection() {
    const t = useTranslations('home.categories');
    const { data: categories, isError } = useQuery({ queryKey: ['categories'], queryFn: getCategories });
    // Les plus fournies d'abord ; à égalité, l'ordre choisi par l'administration
    const shown = categories && [...categories].sort((a, b) => b.organizationCount - a.organizationCount).slice(0, SHOWN);
    if (isError || shown?.length === 0) return null;

    return (
        <HomeSection title={t('title')} text={t('text')} link={{ href: '/categories', label: t('all') }}>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {shown?.map((category) => <li key={category.id}><CategoryCard category={category} /></li>)}
                {!shown && Array.from({ length: SHOWN }, (_, i) => <li key={i}><Skeleton className="h-36 rounded-xl" /></li>)}
            </ul>
        </HomeSection>
    );
}
