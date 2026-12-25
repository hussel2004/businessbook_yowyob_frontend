/**
 * Organization Domain Types
 */
import type { OrderMode } from './activity';

export interface Organization {
    id: string;
    ownerId: string;
    code: string;
    longName: string;
    shortName: string;
    slug: string;
    tagline?: string;
    description?: string;
    logoUrl?: string;
    logoThumbnailUrl?: string;
    coverImageUrl?: string;
    legalForm?: string;
    registrationNumber?: string;
    taxNumber?: string;
    yearFounded?: number;
    employeeCountRange?: string;
    annualRevenueRange?: string;
    capital?: number;
    websiteUrl?: string;
    spokenLanguages?: string;
    acceptedPaymentMethods?: string;
    status: 'pending' | 'active' | 'suspended';
    isVerified: boolean;
    verifiedAt?: string;
    isFeatured: boolean;
    featuredUntil?: string;
    /** Séparés par des virgules */
    keywords?: string;
    categoryId?: string;
    address?: Address;
    contacts?: ContactInfo[];
    profileCompletionPct: number;
    createdAt: string;
    updatedAt: string;
}

export interface Agency {
    id: string;
    organizationId: string;
    name?: string;
    description?: string;
    agencyType: string;
    isHeadquarters: boolean;

    logoUrl?: string;
    coverImageUrl?: string;
    address?: Address;
    contacts?: ContactInfo[];
    openingHours?: OpeningHour[];
    createdAt: string;
    updatedAt: string;
}

export interface Address {
    id: string;
    addressType: 'office' | 'store' | 'warehouse' | 'home' | 'other';
    label?: string;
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
    isDefault: boolean;
    isPublic: boolean;
}

export interface OpeningHour {
    id?: string;
    agencyId?: string;
    dayOfWeek: number; // 1 = Monday, 7 = Sunday
    opensAt?: string;  // "HH:mm"
    closesAt?: string; // "HH:mm"
    isClosed: boolean;
    is24h: boolean;
    opensAt2?: string; // For split hours (e.g., lunch break)
    closesAt2?: string;
    notes?: string;
}

export interface Service {
    id: string;
    organizationId: string;
    agencyId?: string;
    categoryId?: string;
    name: string;
    description?: string;
    priceType: 'fixed' | 'range' | 'starting_from' | 'by_quote' | 'free';
    priceMin?: number;
    priceMax?: number;
    currency: string;
    priceUnit?: string;
    durationMinutes?: number;
    imageUrl?: string;
    isActive: boolean;
    displayOrder: number;
    /** Comment on l'obtient en ligne ; AUTO suit le modèle d'activité */
    orderMode?: OrderMode | null;
    createdAt: string;
    updatedAt: string;
}

export interface ContactInfo {
    id: string;
    contactType: 'phone' | 'email' | 'whatsapp' | 'telegram' | 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'tiktok' | 'youtube' | 'other';
    label?: string;
    value: string;
    isPrimary: boolean;
    isPublic: boolean;
}

export interface VerificationDocument {
    id: string;
    organizationId: string;
    organizationName?: string;
    organizationSlug?: string;
    documentType: string;
    documentNumber?: string | null;
    fileUrl: string;
    fileName?: string | null;
    issueDate?: string | null;
    expiryDate?: string | null;
    issuingAuthority?: string | null;
    status: 'pending' | 'approved' | 'rejected';
    /** Motif du refus, ou remarque de l'administration */
    notes?: string | null;
    createdAt: string;
    updatedAt?: string | null;
}

// Form Input Types
export interface CreateAgencyInput {
    name: string;
    description?: string;
    agencyType: string;
    isHeadquarters: boolean;
    address?: CreateAddressInput;
    contacts?: CreateContactInput[];
    logoUrl?: string;
    coverImageUrl?: string;
}

export interface CreateAddressInput {
    addressType: string;
    label?: string;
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
    isDefault: boolean;
    isPublic: boolean;
}

export interface CreateContactInput {
    contactType: string;
    label?: string;
    value: string;
    isPrimary: boolean;
    isPublic: boolean;
}

export interface PostInput {
    title: string;
    content: string;
    /** Un texte vide efface le résumé ou l'image */
    excerpt?: string;
    coverImageUrl?: string;
}

/** Absent : inchangé. Texte vide : effacé. maxUses à 0 : plus de limite. */
export interface PromotionInput {
    title: string;
    description?: string;
    discountType?: 'percentage' | 'fixed_amount' | 'buy_x_get_y' | '';
    discountValue?: number;
    promoCode?: string;
    imageUrl?: string;
    termsConditions?: string;
    startDate: string;
    endDate: string;
    maxUses?: number;
}

export interface VerificationInput {
    documentType: string;
    documentNumber?: string;
    fileUrl: string;
    fileName: string;
    issueDate?: string;
    expiryDate?: string;
    issuingAuthority?: string;
}

export interface AwardInput {
    name: string;
    year?: number;
    description?: string;
    imageUrl?: string;
}
