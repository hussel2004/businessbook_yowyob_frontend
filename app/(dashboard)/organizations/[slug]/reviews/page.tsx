'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { MessageSquare } from 'lucide-react';

import { PageTitle } from '@/components/layout/page-title';
import { RatingSummaryCard } from '@/components/features/reviews/rating-summary';
import { ReviewCard } from '@/components/features/reviews/review-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { FilterBar } from '@/components/ui/filter-bar';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/api/client';
import { getOrganizationRatingSummary } from '@/lib/api/public';
import { deleteReviewResponse, getOwnerReviews, respondToReview, updateReviewResponse, type Review } from '@/lib/api/reviews';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';

const FILTERS = ['all', 'published', 'flagged'] as const;

export default function ReviewsPage() {
    const t = useTranslations('reviews');
    const orgId = useCurrentOrganization().organization!.id;
    const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
    const [page, setPage] = useState(1);

    const { data, isLoading } = useQuery({
        queryKey: ['owner-reviews', orgId, filter, page],
        queryFn: () => getOwnerReviews(orgId, { page: page - 1, size: 10, status: filter === 'all' ? undefined : filter }),
    });
    const { data: summary } = useQuery({
        queryKey: ['rating-summary', orgId],
        queryFn: () => getOrganizationRatingSummary(orgId),
    });

    return (
        <div className="space-y-6">
            <PageTitle title={t('manageTitle')} description={t('manageText')} />
            {summary && <RatingSummaryCard summary={summary} />}
            <FilterBar
                label={t('manageTitle')}
                value={filter}
                onChange={(v) => { setFilter(v); setPage(1); }}
                options={FILTERS.map((value) => ({ value, label: t(`filter.${value}`) }))}
            />
            {isLoading ? <Skeleton className="h-48 rounded-xl" />
                : !data?.content.length ? <EmptyState icon={MessageSquare} title={t('noneReceived')} description={t('noneReceivedText')} />
                    : data.content.map((review) => (
                        <ReviewCard
                            key={review.id}
                            review={review}
                            aside={review.status === 'flagged' && <Badge variant="warning">{t('flagged')}</Badge>}
                            actions={<Response review={review} />}
                        />
                    ))}
            {!!data && data.totalPages > 1 && <Pagination currentPage={page} totalPages={data.totalPages} onPageChange={setPage} />}
        </div>
    );
}

/** Répondre à l'avis, corriger ou retirer sa réponse. */
function Response({ review }: { review: Review }) {
    const t = useTranslations('reviews');
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    const [text, setText] = useState<string | null>(null);

    const save = useMutation({
        mutationFn: (content: string | null) => content === null ? deleteReviewResponse(review.id)
            : review.responseContent ? updateReviewResponse(review.id, content) : respondToReview(review.id, content),
        onSuccess: (_, content) => {
            queryClient.invalidateQueries({ queryKey: ['owner-reviews'] });
            toast.success(t(content === null ? 'responseDeleted' : 'responsePublished'));
            setText(null);
        },
        onError: (e) => toast.error(errorMessage(e, tCommon('error'))),
    });

    if (text === null) {
        return (
            <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setText(review.responseContent ?? '')}>
                    {t(review.responseContent ? 'editResponse' : 'respond')}
                </Button>
                {review.responseContent && (
                    <Button variant="ghost" size="sm" disabled={save.isPending} onClick={() => save.mutate(null)}>{tCommon('delete')}</Button>
                )}
            </div>
        );
    }
    return (
        <div className="space-y-2">
            <Textarea aria-label={t('response')} autoFocus rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
            <p className="text-xs text-muted-foreground">{t('responseHint')}</p>
            <div className="flex gap-2">
                <Button size="sm" disabled={!text.trim()} isLoading={save.isPending} onClick={() => save.mutate(text.trim())}>{t('publishResponse')}</Button>
                <Button size="sm" variant="ghost" onClick={() => setText(null)}>{tCommon('cancel')}</Button>
            </div>
        </div>
    );
}
