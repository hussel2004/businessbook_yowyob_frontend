import { del, get, post } from './client';
import { ENDPOINTS } from './endpoints';
import type { PageResponse } from '@/types/api';
import type { Service } from '@/types/organization';
import type { DayHours } from '@/lib/utils/opening-hours';
import type { Review } from './reviews';

/**
 * Category types
 */
export interface Category {
    id: string;
    name: string;
    slug: string;
    description?: string;
    iconName?: string;
    imageUrl?: string;
    parentId?: string;
    parentName?: string;
    organizationCount: number;
    isActive: boolean;
    displayOrder: number;
    createdAt: string;
    updatedAt: string;
}

export interface CategoryTree extends Category {
    children: CategoryTree[];
}

/**
 * Fetch all categories
 */
export async function getCategories(): Promise<Category[]> {
    return get<Category[]>(ENDPOINTS.CATEGORIES.BASE);
}

/**
 * Fetch categories as tree
 */
export async function getCategoriesTree(): Promise<CategoryTree[]> {
    return get<CategoryTree[]>(ENDPOINTS.CATEGORIES.BASE, { tree: true });
}

/**
 * Fetch a single category by ID
 */
export async function getCategoryById(id: string): Promise<Category> {
    return get<Category>(ENDPOINTS.CATEGORIES.BY_ID(id));
}

/**
 * Fetch a single category by slug
 */
export async function getCategoryBySlug(slug: string): Promise<Category> {
    return get<Category>(ENDPOINTS.CATEGORIES.BY_SLUG(slug));
}

export interface SearchParams {
    q?: string;
    category?: string;
    city?: string;
    lat?: number;
    lon?: number;
    /** En kilomètres, autour du point lat/lon */
    radius?: number;
    verified?: boolean;
    /** Seulement les entreprises qui reçoivent des demandes sur le site */
    online?: boolean;
    /** Seulement les entreprises mises en avant */
    featured?: boolean;
    page?: number;
    size?: number;
    sort?: string;
}

/** Entreprise telle que la rendent la recherche, les favoris et les suggestions. */
export interface OrganizationSummary {
    id: string;
    slug: string;
    longName: string;
    shortName?: string | null;
    tagline?: string | null;
    logoUrl?: string | null;
    coverImageUrl?: string | null;
    categoryId?: string | null;
    categoryName?: string | null;
    city?: string | null;
    averageRating?: number | null;
    reviewCount: number;
    isVerified: boolean;
    isFeatured: boolean;
    /** Reçoit commandes, réservations ou demandes de devis sur le site */
    acceptsOrders?: boolean;
}

/** Agence à placer sur la carte. */
export interface AgencySummary {
    id: string;
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
    name: string;
    isHeadquarters: boolean;
    address?: Address;
    logoUrl?: string | null;
    city?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    categoryName?: string | null;
    averageRating?: number | null;
    reviewCount: number;
    acceptsOrders?: boolean;
}

export const searchOrganizations = (params: SearchParams) =>
    get<PageResponse<OrganizationSummary>>(ENDPOINTS.ORGANIZATIONS.SEARCH, params as Record<string, unknown>);

export const searchAgencies = (params: SearchParams) =>
    get<AgencySummary[]>(ENDPOINTS.AGENCIES.SEARCH, params as Record<string, unknown>);

export const getSearchSuggestions = (text: string) => get<string[]>(ENDPOINTS.SEARCH.SUGGESTIONS, { text });

/**
 * Promotion types
 */
export interface Promotion {
    id: string;
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
    organizationLogo?: string;
    title: string;
    description?: string;
    discountType?: 'percentage' | 'fixed_amount' | 'buy_x_get_y' | null;
    discountValue?: number | null;
    promoCode?: string | null;
    termsConditions?: string | null;
    imageUrl?: string;
    startDate: string;
    endDate: string;
    maxUses?: number | null;
    currentUses?: number | null;
    status: 'draft' | 'active' | 'paused' | 'expired' | 'cancelled';
    isRedeemable?: boolean;
    createdAt: string;
}

/**
 * Fetch all active promotions (public endpoint, no auth required)
 */
export async function getPromotions(page = 0, size = 12, category?: string): Promise<PageResponse<Promotion>> {
    const params: Record<string, unknown> = { page, size };
    if (category) params.category = category;
    return get<PageResponse<Promotion>>('/public/promotions', params);
}

/**
 * Fetch promotions for an organization
 */
export async function getOrganizationPromotions(
    orgId: string,
    page = 0,
    size = 10
): Promise<PageResponse<Promotion>> {
    return get<PageResponse<Promotion>>(ENDPOINTS.ORGANIZATIONS.PROMOTIONS(orgId), { page, size });
}

export interface Post {
    id: string;
    organizationId: string;
    title: string;
    slug: string;
    content: string;
    excerpt?: string;
    coverImageUrl?: string;
    status: 'draft' | 'published' | 'archived';
    publishedAt?: string;
    likesCount: number;
    viewsCount: number;
    /** Vrai si le visiteur connecté l'a aimé */
    hasLiked?: boolean;
    createdAt: string;
}

export const getPostBySlug = (slug: string) => get<Post>(ENDPOINTS.POSTS.BY_SLUG(slug));

export const setPostLiked = (id: string, liked: boolean) =>
    liked ? post<boolean>(ENDPOINTS.POSTS.LIKE(id)) : del<boolean>(ENDPOINTS.POSTS.LIKE(id));

/**
 * Fetch posts for an organization
 */
export async function getOrganizationPosts(
    orgId: string,
    page = 0,
    size = 10
): Promise<PageResponse<Post>> {
    return get<PageResponse<Post>>(ENDPOINTS.ORGANIZATIONS.POSTS(orgId), { page, size });
}

/**
 * Fetch featured promotions
 */
export async function getFeaturedPromotions(size = 6): Promise<Promotion[]> {
    return get<Promotion[]>(ENDPOINTS.PROMOTIONS.FEATURED, { limit: size });
}

/**
 * Organization Full Detail
 */
export interface OrganizationDetail {
    id: string;
    ownerId?: string;
    longName: string;
    shortName: string;
    slug: string;
    tagline?: string;
    description?: string;
    logoUrl?: string;
    coverImageUrl?: string;
    websiteUrl?: string;
    legalForm?: string;
    registrationNumber?: string;
    taxNumber?: string;
    yearFounded?: number;
    employeeCountRange?: string;
    annualRevenueRange?: string;
    capital?: number;
    categoryId?: string;
    categoryName?: string;
    averageRating: number;
    reviewCount: number;
    isVerified: boolean;
    isFeatured: boolean;
    status: string;
    keywords?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
    contacts?: Contact[];
    createdAt: string;
    updatedAt: string;
}

/**
 * Fetch organization by slug or ID (auto-detects UUID format)
 */
export async function getOrganizationBySlug(slugOrId: string): Promise<OrganizationDetail> {
    // Detect if it's a UUID (ID) or a slug
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slugOrId);

    if (isUUID) {
        return get<OrganizationDetail>(ENDPOINTS.ORGANIZATIONS.BY_ID(slugOrId));
    }
    return get<OrganizationDetail>(ENDPOINTS.ORGANIZATIONS.BY_SLUG(slugOrId));
}

/**
 * Fetch organization by ID
 */
export async function getOrganizationById(id: string): Promise<OrganizationDetail> {
    return get<OrganizationDetail>(ENDPOINTS.ORGANIZATIONS.BY_ID(id));
}

/**
 * Address
 */
export interface Address {
    id?: string;
    streetLine1: string;
    streetLine2?: string;
    neighborhood?: string;
    city: string;
    stateProvince?: string;
    postalCode?: string;
    countryCode: string;
    latitude?: number;
    longitude?: number;
    landmark?: string;
    directions?: string;
    formattedAddress?: string;
}

/**
 * Agency
 */
export interface Agency {
    id: string;
    organizationId: string;
    name: string;
    agencyType: string;
    address?: Address;
    isHeadquarters: boolean;
    openingHours?: OpeningHour[];
    description?: string;
    slug?: string;
    logoUrl?: string;
    contacts?: Contact[];
}

export type Organization = OrganizationDetail;

export type OpeningHour = DayHours;

/**
 * Fetch agencies for an organization
 */
export async function getOrganizationAgencies(orgId: string): Promise<Agency[]> {
    return get<Agency[]>(ENDPOINTS.ORGANIZATIONS.AGENCIES(orgId));
}

export type { Service } from '@/types/organization';

/**
 * Fetch services for an organization
 */
export async function getOrganizationServices(orgId: string): Promise<Service[]> {
    return get<Service[]>(ENDPOINTS.ORGANIZATIONS.SERVICES(orgId));
}

/**
 * Media item
 */
export interface MediaItem {
    id: string;
    fileType: string;
    fileUrl: string;
    thumbnailUrl?: string;
    fileName?: string;
    caption?: string;
    altText?: string;
    displayOrder: number;
    isCover: boolean;
}

/**
 * Fetch gallery for an organization
 */
export async function getOrganizationGallery(orgId: string): Promise<MediaItem[]> {
    return get<MediaItem[]>(ENDPOINTS.ORGANIZATIONS.GALLERY(orgId));
}

export type { Review } from './reviews';

export interface RatingSummary {
    averageRating: number;
    totalReviews: number;
    distribution: Record<number, number>;
}

/**
 * Fetch reviews for an organization
 */
export async function getOrganizationReviews(
    orgId: string,
    page = 0,
    size = 10
): Promise<PageResponse<Review>> {
    // Backend returns a Flux (array), not a PageResponse
    const data = await get<any>(ENDPOINTS.ORGANIZATIONS.REVIEWS(orgId), { page, size });

    if (Array.isArray(data)) {
        return {
            content: data,
            totalElements: data.length,
            totalPages: 1,
            size: data.length,
            page: page,
        };
    }

    return data;
}


/**
 * Fetch rating summary for an organization
 */
export async function getOrganizationRatingSummary(orgId: string): Promise<RatingSummary> {
    const stats = await get<Record<string, number>>(ENDPOINTS.ORGANIZATIONS.RATING_SUMMARY(orgId));
    return {
        averageRating: stats.averageRating ?? 0,
        totalReviews: stats.totalRatings ?? 0,
        distribution: Object.fromEntries([1, 2, 3, 4, 5].map((star) => [star, stats[`rating${star}Count`] ?? 0])),
    };
}

/**
 * Submit inquiry to organization
 */
export interface InquiryRequest {
    name: string;
    email: string;
    phone?: string;
    subject?: string;
    message: string;
}

export async function submitInquiry(orgId: string, data: InquiryRequest): Promise<{ id: string }> {
    return post<{ id: string }>(ENDPOINTS.ORGANIZATIONS.INQUIRIES(orgId), data);
}

/**
 * Favorites
 */
export async function addFavorite(organizationId: string): Promise<{ id: string }> {
    return post<{ id: string }>(ENDPOINTS.FAVORITES.BASE, {
        favoritableType: 'ORGANIZATION',
        favoritableId: organizationId
    });
}

export async function removeFavorite(organizationId: string): Promise<void> {
    // Using parameter-based deletion endpoint
    return del(`${ENDPOINTS.FAVORITES.BASE}?type=ORGANIZATION&id=${organizationId}`);
}

export async function checkFavorite(organizationId: string): Promise<{ isFavorite: boolean }> {
    // Backend returns a boolean directly
    const isFavorite = await get<boolean>(`${ENDPOINTS.FAVORITES.CHECK}?type=ORGANIZATION&id=${organizationId}`);
    return { isFavorite };
}



/**
 * Fetch similar organizations
 */
export async function getSimilarOrganizations(orgId: string, limit = 3): Promise<OrganizationSummary[]> {
    return get<OrganizationSummary[]>(`${ENDPOINTS.ORGANIZATIONS.BASE}/${orgId}/similar?limit=${limit}`);
}

/**
 * Award
 */
export interface Award {
    id: string;
    organizationId: string;
    name: string;
    year?: number;
    description?: string;
    imageUrl?: string;
    displayOrder: number;
}

/**
 * Fetch awards for an organization
 */
export async function getOrganizationAwards(orgId: string): Promise<Award[]> {
    return get<Award[]>(ENDPOINTS.ORGANIZATIONS.AWARDS(orgId));
}

/**
 * Contact
 */
export interface Contact {
    id: string;
    organizationId: string;
    contactType: string;
    label?: string;
    value: string;
    isPrimary: boolean;
    isPublic: boolean;
}

/**
 * Fetch contacts for an organization
 */
export async function getOrganizationContacts(orgId: string): Promise<Contact[]> {
    return get<Contact[]>(ENDPOINTS.ORGANIZATIONS.CONTACTS(orgId));
}
