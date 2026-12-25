'use client';

import { useTranslations } from 'next-intl';
import { BadgeCheck, MessageSquare } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { StarRating } from '@/components/ui/star-rating';
import { getAssetUrl } from '@/lib/api/endpoints';
import type { Review } from '@/lib/api/reviews';
import { useFormat } from '@/lib/hooks/use-format';

interface ReviewCardProps {
    review: Review;
    /** À droite du nom : état, compteurs */
    aside?: React.ReactNode;
    /** Sous la réponse de l'entreprise */
    actions?: React.ReactNode;
}

/** Un avis et la réponse de l'entreprise, vus par un visiteur comme par l'équipe. */
export function ReviewCard({ review, aside, actions }: ReviewCardProps) {
    const t = useTranslations('reviews');
    const f = useFormat();
    const name = review.actorName || t('anonymous');
    return (
        <article className="space-y-3 rounded-xl border bg-card p-4">
            <header className="flex items-start gap-3">
                <Avatar src={getAssetUrl(review.actorAvatar)} name={name} />
                <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 font-semibold">
                        {name}
                        {review.isVerifiedPurchase && (
                            <span className="flex items-center gap-1 text-xs font-medium text-success-700 dark:text-success-500" title={t('verifiedHint')}>
                                <BadgeCheck className="h-4 w-4" aria-hidden /> {t('verified')}
                            </span>
                        )}
                    </p>
                    <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <StarRating rating={review.rating} size="sm" />
                        <time dateTime={review.createdAt} title={f.moment(review.createdAt)}>{f.ago(review.createdAt)}</time>
                    </p>
                </div>
                {aside}
            </header>
            {(review.title || review.content) && (
                <div>
                    {review.title && <h4 className="font-semibold">{review.title}</h4>}
                    {review.content && <p className="whitespace-pre-line text-muted-foreground">{review.content}</p>}
                </div>
            )}
            {review.responseContent && (
                <div className="rounded-lg border-l-4 border-primary bg-muted/50 p-3 text-sm">
                    <p className="mb-1 flex items-center gap-2 font-medium"><MessageSquare className="h-4 w-4" aria-hidden /> {t('response')}</p>
                    <p className="whitespace-pre-line text-muted-foreground">{review.responseContent}</p>
                </div>
            )}
            {actions}
        </article>
    );
}
