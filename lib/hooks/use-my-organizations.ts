'use client';

import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getMyOrganizations } from '@/lib/api/organization';
import { useAuthStore } from '@/lib/auth/auth-store';
import type { Organization } from '@/types/organization';
import type { TeamRole } from '@/types/team';

export interface MyOrganization extends Organization {
    viewerRole: TeamRole;
    /** Faux tant que le kernel n'a pas enregistré l'entreprise */
    kernelLinked: boolean;
    categoryName?: string;
    averageRating?: number;
    reviewCount?: number;
    city?: string;
}

export const myOrganizationsKey = ['my-organizations'] as const;

/** Entreprises que je possède ou où je travaille, avec mon rôle dans chacune. */
export function useMyOrganizations() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: myOrganizationsKey,
        queryFn: () => getMyOrganizations() as Promise<MyOrganization[]>,
        enabled: isAuthenticated,
    });
}

const RANK: Record<TeamRole, number> = { STAFF: 0, MANAGER: 1, ADMIN: 2, OWNER: 3 };

/** Ce que mon rôle permet ; le serveur vérifie de toute façon. */
export function rightsOf(role: TeamRole | undefined) {
    const rank = role ? RANK[role] : -1;
    return { canAnswer: rank >= 0, canEdit: rank >= 1, canManageTeam: rank >= 2, isOwner: rank === 3 };
}

/** Entreprise dont on parcourt l'espace de gestion (/organizations/{slug}/…), sinon null. */
export function useCurrentOrganization() {
    const slug = usePathname()?.match(/^\/organizations\/([^/]+)/)?.[1];
    const { data, isLoading } = useMyOrganizations();
    const inBusiness = !!slug && slug !== 'create';
    const organization = inBusiness ? data?.find((o) => o.slug === slug || o.id === slug) ?? null : null;
    return { slug: inBusiness ? slug : null, organization, isLoading, ...rightsOf(organization?.viewerRole) };
}
