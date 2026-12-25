import { del, get, post } from './client';

export type InquiryStatus = 'new' | 'read' | 'replied' | 'closed' | 'spam';

/** Message écrit à une entreprise, avec sa réponse. */
export interface Inquiry {
    id: string;
    organizationId: string;
    /** Remplis dans mes messages envoyés seulement */
    organizationName?: string | null;
    organizationSlug?: string | null;
    senderId: string | null;
    senderName: string | null;
    senderEmail: string | null;
    senderPhone: string | null;
    subject: string | null;
    message: string;
    status: InquiryStatus;
    readAt: string | null;
    repliedAt: string | null;
    replyMessage: string | null;
    createdAt: string;
}

export const getReceivedMessages = (orgId: string, status: InquiryStatus | undefined, page: number, size: number) =>
    get<Inquiry[]>(`/organizations/${orgId}/inquiries`, { status, page, size });

export const getUnreadMessageCount = (orgId: string) =>
    get<{ count: number }>(`/organizations/${orgId}/inquiries/unread/count`).then((r) => r.count);

export const getSentMessages = (page: number, size: number) => get<Inquiry[]>('/inquiries/sent', { page, size });

export const getInquiry = (id: string) => get<Inquiry>(`/inquiries/${id}`);

export const markInquiryAsRead = (id: string) => post<Inquiry>(`/inquiries/${id}/read`);

export const replyToInquiry = (id: string, replyMessage: string) => post<Inquiry>(`/inquiries/${id}/reply`, { replyMessage });

export const closeInquiry = (id: string) => post<Inquiry>(`/inquiries/${id}/close`);

export const markInquiryAsSpam = (id: string) => post<Inquiry>(`/inquiries/${id}/spam`);

export const deleteInquiry = (id: string) => del(`/inquiries/${id}`);
