import { get, post, put, del } from './client';
import type { InvitableRole, TeamInvitation, TeamMember } from '@/types/team';

const members = (orgId: string) => `/organizations/${orgId}/members`;

export const getMembers = (orgId: string) => get<TeamMember[]>(members(orgId));

export const inviteMember = (orgId: string, email: string, role: InvitableRole) =>
    post<TeamMember>(`${members(orgId)}/invite`, { email, role });

export const updateMemberRole = (orgId: string, memberId: string, role: InvitableRole) =>
    put<TeamMember>(`${members(orgId)}/${memberId}`, { role });

export const removeMember = (orgId: string, memberId: string) => del(`${members(orgId)}/${memberId}`);

// Invitations reçues

export const getMyInvitations = () => get<TeamInvitation[]>('/invitations');

export const acceptInvitation = (id: string) => post<void>(`/invitations/${id}/accept`);

export const declineInvitation = (id: string) => del(`/invitations/${id}`);
