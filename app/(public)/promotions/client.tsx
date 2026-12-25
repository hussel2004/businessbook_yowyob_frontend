'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ExternalLink, Gift, Rocket } from 'lucide-react';

import { PromotionCard, PromotionSkeleton } from '@/components/features/promotions/promotion-card';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { getCategories, getPromotions } from '@/lib/api/public';

const PAGE_SIZE = 12;

export default function PromotionsPage() {
    const t = useTranslations('promotions');
    const tCommon = useTranslations('common');
    const [page, setPage] = useState(0);
    const [category, setCategory] = useState('');

    const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: getCategories, staleTime: 10 * 60_000 });
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['promotions', page, category],
        queryFn: () => getPromotions(page, PAGE_SIZE, category || undefined),
        staleTime: 5 * 60_000,
    });
    const promotions = data?.content ?? [];

    return (
        <div className="container-wrapper space-y-8 py-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold md:text-4xl">{t('title')}</h1>
                    <p className="mt-2 max-w-2xl text-muted-foreground">{t('text')}</p>
                </div>
                <div className="w-full sm:w-64">
                    <Select aria-label={t('category')} value={category} onChange={(e) => { setCategory(e.target.value); setPage(0); }}>
                        <option value="">{t('allCategories')}</option>
                        {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
                    </Select>
                </div>
            </div>

            {isLoading ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <PromotionSkeleton key={i} />)}</div>
            ) : error ? (
                <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
            ) : promotions.length === 0 ? (
                <EmptyState icon={Gift} title={t('none')} description={t('noneText')} />
            ) : (
                <>
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{promotions.map((promo) => <PromotionCard key={promo.id} promo={promo} />)}</div>
                    {data!.totalPages > 1 && (
                        <div className="flex justify-center"><Pagination currentPage={page + 1} totalPages={data!.totalPages} onPageChange={(p) => setPage(p - 1)} /></div>
                    )}
                </>
            )}

            {/* Yowyob Link, la plateforme de mise en avant de l'écosystème */}
            <section className="mx-auto flex max-w-2xl flex-col items-center gap-4 rounded-xl border border-secondary/30 bg-secondary/5 p-8 text-center">
                <Rocket className="h-10 w-10 text-secondary" aria-hidden />
                <div>
                    <h2 className="text-xl font-bold">{t('linkTitle')}</h2>
                    <p className="mt-2 text-muted-foreground">{t('linkText')}</p>
                </div>
                <a href="https://link-dev.yowyob.com/" target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'secondary' })}>
                    <ExternalLink className="mr-2 h-4 w-4" aria-hidden /> {t('linkAction')}
                </a>
            </section>
        </div>
    );
}
