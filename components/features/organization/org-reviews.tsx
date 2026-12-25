'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { Flag, PenLine, ThumbsDown, ThumbsUp } from 'lucide-react';

import { RatingSummaryCard } from '@/components/features/reviews/rating-summary';
import { ReviewCard } from '@/components/features/reviews/review-card';
import { ReviewForm } from '@/components/features/reviews/review-form';
import { AuthPromptModal } from '@/components/ui/auth-prompt-modal';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/api/client';
import type { RatingSummary } from '@/lib/api/public';
import { hasUserReviewed, removeVote, REPORT_REASONS, reportReview, voteOnReview, type ReportReason, type Review, type Vote } from '@/lib/api/reviews';
import { useAuthStore } from '@/lib/auth/auth-store';
import { useAuthPrompt } from '@/lib/hooks/use-auth-prompt';
import { cn } from '@/lib/utils/cn';

interface OrgReviewsProps {
    reviews: Review[];
    summary?: RatingSummary;
    organizationId: string;
    ownerId?: string;
}

export function OrgReviews({ reviews, summary, organizationId, ownerId }: OrgReviewsProps) {
    const t = useTranslations('reviews');
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    const { isAuthenticated, user } = useAuthStore();
    const { showPrompt, promptAction, closePrompt, requireAuth } = useAuthPrompt();
    const [writing, setWriting] = useState(false);
    const [reported, setReported] = useState<Review | null>(null);

    const isOwner = !!user && !!ownerId && user.actorId === ownerId;
    const { data: alreadyReviewed } = useQuery({
        queryKey: ['has-reviewed', organizationId],
        queryFn: () => hasUserReviewed(organizationId),
        enabled: isAuthenticated && !isOwner,
    });

    const vote = useMutation<unknown, unknown, { review: Review; vote: Vote }>({
        mutationFn: ({ review, vote: choice }) => (review.userVote === choice ? removeVote(review.id) : voteOnReview(review.id, choice)),
        onSettled: () => queryClient.invalidateQueries({ queryKey: ['organization'] }),
        onError: (e) => toast.error(errorMessage(e, tCommon('error'))),
    });

    const voteButton = (review: Review, choice: Vote) => {
        const Icon = choice === 'helpful' ? ThumbsUp : ThumbsDown;
        const chosen = review.userVote === choice;
        return (
            <button
                type="button"
                aria-pressed={chosen}
                disabled={vote.isPending}
                onClick={() => requireAuth(t('toVote'), () => vote.mutate({ review, vote: choice }))}
                className={cn('flex items-center gap-1.5 transition-colors hover:text-foreground', chosen && 'font-semibold text-primary')}
            >
                <Icon className={cn('h-4 w-4', chosen && 'fill-current')} aria-hidden />
                {t(choice, { count: (choice === 'helpful' ? review.helpfulCount : review.unhelpfulCount) ?? 0 })}
            </button>
        );
    };

    return (
        <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">{t('heading')}</h3>
                {isOwner ? null : alreadyReviewed ? (
                    <p className="text-sm text-muted-foreground">{t('already')}</p>
                ) : (
                    <Button onClick={() => requireAuth(t('toReview'), () => setWriting(true))}>
                        <PenLine className="mr-2 h-4 w-4" aria-hidden /> {t('write')}
                    </Button>
                )}
            </div>

            {summary && <RatingSummaryCard summary={summary} />}

            {reviews.length === 0 ? (
                <p className="py-8 text-center text-muted-foreground">{t('none')}</p>
            ) : reviews.map((review) => (
                <ReviewCard
                    key={review.id}
                    review={review}
                    actions={review.actorId !== user?.actorId && (
                        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                            {voteButton(review, 'helpful')}
                            {voteButton(review, 'unhelpful')}
                            <button
                                type="button"
                                onClick={() => requireAuth(t('toReport'), () => setReported(review))}
                                className="ml-auto flex items-center gap-1.5 hover:text-foreground"
                            >
                                <Flag className="h-4 w-4" aria-hidden /> {t('report')}
                            </button>
                        </div>
                    )}
                />
            ))}

            <Modal open={writing} onOpenChange={setWriting}>
                <ReviewForm organizationId={organizationId} onClose={() => setWriting(false)} />
            </Modal>
            {reported && <ReportDialog review={reported} onClose={() => setReported(null)} />}
            <AuthPromptModal isOpen={showPrompt} onClose={closePrompt} action={promptAction} />
        </section>
    );
}

function ReportDialog({ review, onClose }: { review: Review; onClose: () => void }) {
    const t = useTranslations('reviews');
    const tCommon = useTranslations('common');
    const [reason, setReason] = useState<ReportReason>('spam');
    const [description, setDescription] = useState('');
    const send = useMutation({
        mutationFn: () => reportReview(review.id, reason, description),
        onSuccess: () => { toast.success(t('reported')); onClose(); },
        onError: (e) => toast.error(errorMessage(e, tCommon('error'))),
    });
    return (
        <Modal open onOpenChange={onClose} size="sm">
            <ModalHeader><ModalTitle>{t('reportTitle')}</ModalTitle></ModalHeader>
            <ModalBody className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="report-reason">{t('reason')}</Label>
                    <Select id="report-reason" value={reason} onChange={(e) => setReason(e.target.value as ReportReason)}>
                        {REPORT_REASONS.map((r) => <option key={r} value={r}>{t(`reasons.${r}`)}</option>)}
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="report-details">{t('details')} <span className="font-normal text-muted-foreground">({tCommon('optional')})</span></Label>
                    <Textarea id="report-details" rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
            </ModalBody>
            <ModalFooter className="gap-2">
                <Button variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                <Button onClick={() => send.mutate()} isLoading={send.isPending}>{t('report')}</Button>
            </ModalFooter>
        </Modal>
    );
}
