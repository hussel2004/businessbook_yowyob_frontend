/** Personne connectée, telle que la rend GET /auth/me. */
export interface User {
    /** Compte dans le kernel */
    id: string;
    /** Profil dans l'annuaire, celui que portent avis, messages et commandes */
    actorId: string;
    email: string | null;
    accountType: 'VISITOR' | 'BUSINESS';
    isPlatformAdmin: boolean;
    isPlatformSuperAdmin: boolean;
    /** Nom public, affiché sur les avis */
    displayName: string | null;
    firstName: string | null;
    lastName: string | null;
    avatarUrl: string | null;
    /** Compte suspendu : lecture seule, avec le motif à afficher */
    isSuspended: boolean;
    suspensionReason: string | null;
}

/** Compte du kernel que l'adresse et le mot de passe ouvrent. */
export interface KernelAccount {
    contextId: string;
    organizations?: { displayName: string | null }[] | null;
}

export interface SignInAccounts {
    selectionToken: string;
    contexts: KernelAccount[];
}
