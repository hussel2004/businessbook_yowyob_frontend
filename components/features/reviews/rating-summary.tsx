'use client';

import { useTranslations } from 'next-intl';
import { Star } from 'lucide-react';
import { StarRating } from '@/components/ui/star-rating';
import { useFormat } from '@/lib/hooks/use-format';
import type { RatingSummary } from '@/lib/api/public';

/** Note moyenne et répartition des notes. */
export function RatingSummaryCard({ summary }: { summary: RatingSummary }) {
    const t = useTranslations('reviews');
    const f = useFormat();
    if (!summary.totalReviews) return null;
    return (
        <div className="flex flex-col items-center gap-6 rounded-xl border bg-card p-6 sm:flex-row">
            <div className="flex flex-col items-center text-center">
                <p className="text-4xl font-bold tabular-nums">{f.rating(summary.averageRating)}</p>
                <StarRating rating={summary.averageRating} />
                <p className="mt-1 text-sm text-muted-foreground">{t('count', { count: summary.totalReviews })}</p>
            </div>
            <dl className="w-full flex-1 space-y-1.5 text-sm">
                {[5, 4, 3, 2, 1].map((star) => {
                    const count = summary.distribution[star] ?? 0;
                    return (
                        <div key={star} className="flex items-center gap-2">
                            <dt className="flex w-8 items-center gap-1 tabular-nums">{star} <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" aria-hidden /></dt>
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                                <div className="h-full rounded-full bg-yellow-400" style={{ width: `${(count / summary.totalReviews) * 100}%` }} />
                            </div>
                            <dd className="w-8 text-right tabular-nums text-muted-foreground">{count}</dd>
                        </div>
                    );
                })}
            </dl>
        </div>
    );
}
