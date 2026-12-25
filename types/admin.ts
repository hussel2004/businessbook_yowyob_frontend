/** Chiffres de la plateforme, calculés au moment de la demande. */
export interface AdminStats {
    totalUsers: number;
    businessOwners: number;
    newUsersThisMonth: number;
    suspendedUsers: number;
    totalOrganizations: number;
    verifiedOrganizations: number;
    suspendedOrganizations: number;
    newOrgsThisMonth: number;
    pendingVerifications: number;
    pendingReports: number;
    totalReviews: number;
    activePromotions: number;
    activeActivities: number;
    ordersThisMonth: number;
}

export interface AdminAccount {
    /** Profil dans l'annuaire, le même identifiant que « actorId » */
    id: string;
    name: string | null;
    /** Connue après la première connexion */
    email: string | null;
    avatarUrl: string | null;
    city: string | null;
    role: 'BUSINESS_OWNER' | 'VISITOR';
    isSuspended: boolean;
    suspendedAt: string | null;
    suspensionReason: string | null;
    createdAt: string;
    organizationCount: number;
    reviewCount: number;
}

export interface AdminBusiness {
    id: string;
    ownerName: string | null;
    ownerEmail: string | null;
    longName: string;
    slug: string;
    logoUrl: string | null;
    status: string;
    isVerified: boolean;
    isFeatured: boolean;
    featuredUntil: string | null;
    createdAt: string;
    city: string | null;
    categoryName: string | null;
    reviewCount: number;
    averageRating: number | null;
    viewsThisMonth: number;
    /** Reliée à son organisation dans le kernel, sans quoi elle ne peut pas vendre en ligne */
    kernelLinked: boolean;
}

export interface AdminCategory {
    id: string;
    parentId: string | null;
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
    displayOrder: number | null;
    isActive: boolean | null;
    organizationCount: number | null;
}

export interface CategoryInput {
    name: string;
    /** null pour une catégorie du premier niveau */
    parentId: string | null;
    description: string;
    imageUrl: string;
    displayOrder: number;
    isActive: boolean;
}

/** DELETE retire l'avis, WARN le garde et avertit son auteur, DISMISS le garde. */
export type ReportDecision = 'DELETE' | 'WARN' | 'DISMISS';

/** Signalement d'un avis. */
export interface ReviewReport {
    id: string;
    targetTitle: string | null;
    targetContent: string | null;
    targetRating: number;
    /** « flagged » : masqué par le nombre de signalements, en attendant une décision */
    targetStatus: string;
    targetAuthor: string | null;
    reportCount: number;
    organizationName: string | null;
    organizationSlug: string | null;
    reason: string;
    description: string | null;
    reporterName: string | null;
    status: 'PENDING' | 'RESOLVED' | 'DISMISSED';
    actionTaken: 'deleted' | 'warning' | 'none' | null;
    moderatorNotes: string | null;
    createdAt: string;
    resolvedAt: string | null;
}
