/**
 * Organization API Functions
 * Dashboard management APIs for organizations
 */

import { get, post, put, del, upload } from './client';
import type {
    Organization,
    Agency,
    OpeningHour,
    VerificationDocument,
    Service,
    ContactInfo,
    AwardInput,
    CreateAgencyInput,
    CreateContactInput,
    PostInput,
    PromotionInput,
    VerificationInput,
} from '@/types/organization';
import type { PageResponse } from '@/types/api';
import type { Award, MediaItem, Post, Promotion } from './public';
import { ENDPOINTS } from './endpoints';

// ============================================
// Organizations
// ============================================

export async function getMyOrganizations(): Promise<Organization[]> {
    return get<Organization[]>('/organizations/my');
}

/** Ce que le formulaire d'entreprise envoie ; un champ absent garde sa valeur. */
export type OrganizationInput = Partial<Pick<Organization,
    'longName' | 'shortName' | 'tagline' | 'description' | 'categoryId' | 'logoUrl' | 'coverImageUrl' | 'legalForm' | 'registrationNumber'
    | 'taxNumber' | 'yearFounded' | 'employeeCountRange' | 'annualRevenueRange' | 'capital' | 'websiteUrl' | 'keywords'
>> & { contacts?: CreateContactInput[] };

export async function createOrganization(data: OrganizationInput): Promise<Organization> {
    return post<Organization>('/organizations', data);
}

export async function updateOrganization(id: string, data: OrganizationInput): Promise<Organization> {
    return put<Organization>(`/organizations/${id}`, data);
}

export async function deleteOrganization(id: string): Promise<void> {
    return del(`/organizations/${id}`);
}

// ============================================
// Contacts
// ============================================

export async function getContacts(organizationId: string): Promise<ContactInfo[]> {
    return get<ContactInfo[]>(`/organizations/${organizationId}/contacts`);
}

// ============================================
// Agencies
// ============================================

export async function getAgencies(organizationId: string): Promise<Agency[]> {
    return get<Agency[]>(`/organizations/${organizationId}/agencies`);
}

export async function createAgency(organizationId: string, data: CreateAgencyInput): Promise<Agency> {
    return post<Agency>(`/organizations/${organizationId}/agencies`, data);
}

export async function updateAgency(agencyId: string, data: Partial<CreateAgencyInput>): Promise<Agency> {
    return put<Agency>(`/organizations/agencies/${agencyId}`, data);
}

export async function deleteAgency(agencyId: string): Promise<void> {
    return del(`/organizations/agencies/${agencyId}`);
}

// ============================================
// Opening Hours
// ============================================

export async function setOpeningHours(agencyId: string, hours: OpeningHour[]): Promise<OpeningHour[]> {
    return put<OpeningHour[]>(`/organizations/agencies/${agencyId}/hours`, hours);
}

// ============================================
// Photos
// ============================================

export const uploadPhoto = (organizationId: string, file: File) =>
    upload<MediaItem>(ENDPOINTS.ORGANIZATIONS.MEDIA(organizationId), file);

export const updatePhoto = (id: string, data: { caption: string }) => put<MediaItem>(`/media/${id}`, data);

export const reorderPhotos = (organizationId: string, ids: string[]) =>
    post<void>(`/media/reorder?type=organization&ownerId=${organizationId}`, ids);

export const deletePhoto = (id: string) => del(`/media/${id}`);

// ============================================
// Articles
// ============================================

/** Pour l'entreprise : brouillons et archives compris. */
export const getManagedPosts = (organizationId: string, params: { status?: Post['status']; page: number; size: number }) =>
    get<PageResponse<Post>>(ENDPOINTS.ORGANIZATIONS.POSTS(organizationId), params);

export const createPost = (organizationId: string, data: PostInput) => post<Post>(ENDPOINTS.ORGANIZATIONS.POSTS(organizationId), data);
export const updatePost = (id: string, data: PostInput) => put<Post>(`/posts/${id}`, data);
export const publishPost = (id: string) => post<Post>(`/posts/${id}/publish`);
export const archivePost = (id: string) => post<Post>(`/posts/${id}/archive`);
export const deletePost = (id: string) => del(`/posts/${id}`);

// ============================================
// Promotions
// ============================================

export const createPromotion = (organizationId: string, data: PromotionInput) =>
    post<Promotion>(ENDPOINTS.ORGANIZATIONS.PROMOTIONS(organizationId), data);
export const updatePromotion = (id: string, data: PromotionInput) => put<Promotion>(`/promotions/${id}`, data);
export const activatePromotion = (id: string) => post<Promotion>(`/promotions/${id}/activate`);
export const pausePromotion = (id: string) => post<Promotion>(`/promotions/${id}/pause`);
/** Un client vient d'en profiter. */
export const countPromotionUse = (id: string) => post<Promotion>(`/promotions/${id}/redeem`);
export const deletePromotion = (id: string) => del(`/promotions/${id}`);

// ============================================
// Distinctions
// ============================================

export const createAward = (organizationId: string, data: AwardInput) => post<Award>(ENDPOINTS.ORGANIZATIONS.AWARDS(organizationId), data);
export const updateAward = (organizationId: string, id: string, data: AwardInput) =>
    put<Award>(`${ENDPOINTS.ORGANIZATIONS.AWARDS(organizationId)}/${id}`, data);
export const deleteAward = (organizationId: string, id: string) => del(`${ENDPOINTS.ORGANIZATIONS.AWARDS(organizationId)}/${id}`);

// ============================================
// Services
// ============================================

export async function getOrganizationServices(organizationId: string): Promise<Service[]> {
    return get<Service[]>(`/organizations/${organizationId}/services`);
}

export async function createService(organizationId: string, data: Partial<Service>): Promise<Service> {
    return post<Service>(`/organizations/${organizationId}/services`, data);
}

export async function updateService(serviceId: string, data: Partial<Service>): Promise<Service> {
    return put<Service>(`/services/${serviceId}`, data);
}

export async function deleteService(serviceId: string): Promise<void> {
    return del(`/services/${serviceId}`);
}

// ============================================
// Vérification
// ============================================

export const getVerificationDocuments = (organizationId: string) =>
    get<VerificationDocument[]>(ENDPOINTS.ORGANIZATIONS.VERIFICATION(organizationId));

/** Dépose une pièce que seules l'entreprise et l'administration pourront lire. */
export const uploadVerificationFile = (file: File) => upload<{ url: string }>('/uploads/verification', file);

export const submitVerificationDocument = (organizationId: string, data: VerificationInput) =>
    post<VerificationDocument>(ENDPOINTS.ORGANIZATIONS.VERIFICATION(organizationId), data);

export const deleteVerificationDocument = (id: string) => del(`/verification/${id}`);
