import { del, get, post } from './client';

export type SuggestionStatus = 'new' | 'read' | 'noted' | 'done';

export interface Suggestion {
    id: string;
    organizationId: string;
    senderName: string;
    senderEmail?: string | null;
    category?: 'amelioration' | 'produit' | 'service' | 'autre' | null;
    content: string;
    status: SuggestionStatus;
    createdAt: string;
}

export interface CreateSuggestionData {
    senderName: string;
    senderEmail?: string;
    category?: string;
    content: string;
}

const path = (organizationId: string) => `/organizations/${organizationId}/suggestions`;

/** Ouvert à tout visiteur, même sans compte. */
export const createSuggestion = (organizationId: string, data: CreateSuggestionData) => post<Suggestion>(path(organizationId), data);

export const getOrganizationSuggestions = (organizationId: string, params: { status?: SuggestionStatus; page: number; size: number }) =>
    get<Suggestion[]>(path(organizationId), params);

/** Nombre de suggestions pas encore lues. */
export const getNewSuggestionsCount = (organizationId: string) => get<{ count: number }>(`${path(organizationId)}/count`);

export const setSuggestionStatus = (id: string, status: Exclude<SuggestionStatus, 'new'>) => post<Suggestion>(`/suggestions/${id}/${status}`);

export const deleteSuggestion = (id: string) => del(`/suggestions/${id}`);
