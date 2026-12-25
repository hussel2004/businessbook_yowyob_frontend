/**
 * Adresse de l'API. Le navigateur l'appelle par un chemin relatif, sur n'importe quel domaine, sauf si une autre adresse
 * a été fixée à la construction. Un rendu côté serveur a besoin de l'adresse complète : BACKEND_URL, que Next ne montre
 * jamais au navigateur.
 */
export function getApiBaseUrl(): string {
    const backendUrl = process.env.BACKEND_URL;
    return backendUrl ? `${backendUrl.replace(/\/$/, '')}/api` : process.env.NEXT_PUBLIC_API_URL || '/api';
}

/** Adresse d'un fichier déposé (« /uploads/… »), lisible par le navigateur. */
export function getAssetUrl(path: string | null | undefined): string | undefined {
    if (!path) return undefined;
    return /^(https?:|blob:|\/)/.test(path) ? path : `/${path}`;
}

export const ENDPOINTS = {
    ORGANIZATIONS: {
        BASE: '/organizations',
        BY_ID: (id: string) => `/organizations/${id}`,
        BY_SLUG: (slug: string) => `/organizations/slug/${slug}`,
        SEARCH: '/organizations/search',
        AGENCIES: (orgId: string) => `/organizations/${orgId}/agencies`,
        AGENCY_BY_ID: (agencyId: string) => `/organizations/agencies/${agencyId}`,
        SERVICES: (orgId: string) => `/organizations/${orgId}/services`,
        CONTACTS: (orgId: string) => `/organizations/${orgId}/contacts`,
        POSTS: (orgId: string) => `/organizations/${orgId}/posts`,
        PROMOTIONS: (orgId: string) => `/organizations/${orgId}/promotions`,
        REVIEWS: (orgId: string) => `/organizations/${orgId}/reviews`,
        RATING_SUMMARY: (orgId: string) => `/organizations/${orgId}/rating-summary`,
        MEDIA: (orgId: string) => `/organizations/${orgId}/media`,
        GALLERY: (orgId: string) => `/organizations/${orgId}/gallery`,
        INQUIRIES: (orgId: string) => `/organizations/${orgId}/inquiries`,
        VERIFICATION: (orgId: string) => `/organizations/${orgId}/verification`,
        AWARDS: (orgId: string) => `/organizations/${orgId}/awards`,
    },
    AGENCIES: {
        SEARCH: '/agencies/search',
    },
    CATEGORIES: {
        BASE: '/categories',
        BY_ID: (id: string) => `/categories/${id}`,
        BY_SLUG: (slug: string) => `/categories/slug/${slug}`,
    },
    POSTS: {
        BY_SLUG: (slug: string) => `/posts/slug/${slug}`,
        LIKE: (id: string) => `/posts/${id}/like`,
    },
    PROMOTIONS: {
        FEATURED: '/promotions/featured',
    },
    FAVORITES: {
        BASE: '/favorites',
        CHECK: '/favorites/check',
    },
    SEARCH: {
        SUGGESTIONS: '/search/suggestions',
    },
    NOTIFICATIONS: {
        BASE: '/notifications',
        UNREAD_COUNT: '/notifications/unread-count',
        BY_ID: (id: string) => `/notifications/${id}`,
        READ: (id: string) => `/notifications/${id}/read`,
        READ_ALL: '/notifications/read-all',
    },
    ANALYTICS: {
        VIEW: '/analytics/view',
        CLICK: (type: string) => `/analytics/click/${type}`,
        ORGANIZATION: (id: string) => `/analytics/organizations/${id}`,
        DAILY: (id: string) => `/analytics/organizations/${id}/daily`,
    },
} as const;
