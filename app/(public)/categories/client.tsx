'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { CategoryCard } from '@/components/features/organizations/category-card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { getCategories } from '@/lib/api/public';

export default function CategoriesPage() {
    const t = useTranslations('categories');
    const { data: categories, isPending, isError, refetch } = useQuery({ queryKey: ['categories'], queryFn: getCategories });
    return (
        <div className="container-wrapper space-y-8 py-12">
            <div>
                <h1 className="text-3xl font-bold md:text-4xl">{t('pageTitle')}</h1>
                <p className="mt-2 max-w-2xl text-muted-foreground">{t('pageSubtitle')}</p>
            </div>
            {isError ? (
                <EmptyState icon="error" title={t('loadError')} action={<Button onClick={() => refetch()}>{t('retry')}</Button>} />
            ) : categories?.length === 0 ? (
                <EmptyState title={t('emptyTitle')} />
            ) : (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                    {isPending
                        ? Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)
                        : categories.map((category) => <CategoryCard key={category.id} category={category} />)}
                </div>
            )}
        </div>
    );
}
