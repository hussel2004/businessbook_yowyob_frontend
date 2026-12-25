export type TeamRole = 'OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF';
export type InvitableRole = Exclude<TeamRole, 'OWNER'>;

export interface TeamMember {
    /** null pour le propriétaire, qu'on ne retire pas */
    id: string | null;
    actorId: string;
    name: string | null;
    email: string | null;
    avatarUrl: string | null;
    role: TeamRole;
    status: string;
    invitedAt: string | null;
    joinedAt: string | null;
}

/** Invitation reçue par la personne connectée. */
export interface TeamInvitation {
    id: string;
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
    organizationLogo: string | null;
    role: InvitableRole;
    invitedAt: string;
}
