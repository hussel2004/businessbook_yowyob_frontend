import { del, get, post, put } from './client';
import type { PageResponse } from '@/types/api';

export interface Review {
    id: string;
    organizationId: string;
    actorId: string;
    actorName: string | null;
    actorAvatar?: string | null;
    rating: number;
    title?: string | null;
    content?: string | null;
    /** Constaté par le serveur dans les demandes terminées */
    isVerifiedPurchase: boolean;
    visitDate?: string | null;
    status: 'pending' | 'published' | 'flagged' | 'rejected' | 'deleted';
    helpfulCount: number;
    unhelpfulCount: number;
    responseId?: string | null;
    responseContent?: string | null;
    responseDate?: string | null;
    /** Vote du visiteur connecté */
    userVote?: Vote | null;
    createdAt: string;
}

export type Vote = 'helpful' | 'unhelpful';
export const REPORT_REASONS = ['spam', 'offensive', 'fake', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

// Clients

export const createReview = (orgId: string, review: { rating: number; title: string; content: string }) =>
    post<Review>(`/organizations/${orgId}/reviews`, review);

export const hasUserReviewed = (orgId: string) => get<boolean>(`/organizations/${orgId}/reviews/check`);

export const voteOnReview = (reviewId: string, vote: Vote) =>
    post<{ helpfulCount: number; unhelpfulCount: number }>(`/reviews/${reviewId}/vote`, {
        voteType: vote === 'helpful' ? 'helpful' : 'not_helpful',
    });

export const removeVote = (reviewId: string) => del(`/reviews/${reviewId}/vote`);

export const reportReview = (reviewId: string, reason: ReportReason, description: string) =>
    post<void>(`/reviews/${reviewId}/report`, { reason, description });

// Entreprise

export const getOwnerReviews = (orgId: string, params?: { page?: number; size?: number; status?: string }) =>
    get<PageResponse<Review>>(`/organizations/${orgId}/reviews/manage`, params);

export const respondToReview = (reviewId: string, content: string) => post(`/reviews/${reviewId}/respond`, { content });

export const updateReviewResponse = (reviewId: string, content: string) => put(`/reviews/${reviewId}/respond`, { content });

export const deleteReviewResponse = (reviewId: string) => del(`/reviews/${reviewId}/respond`);
