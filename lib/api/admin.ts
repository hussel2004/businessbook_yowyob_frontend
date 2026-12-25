import { del, get, post, put } from './client';
import type { AdminAccount, AdminBusiness, AdminCategory, AdminStats, CategoryInput, ReportDecision, ReviewReport } from '@/types/admin';
import type { PageResponse } from '@/types/api';
import type { VerificationDocument } from '@/types/organization';

interface PageQuery {
    page: number;
    size: number;
}

// Chiffres

export const getAdminStats = () => get<AdminStats>('/admin/dashboard/stats');

/** Un point par jour, même sans inscription. */
export const getSignups = (days: number) => get<{ date: string; value: number }[]>('/admin/dashboard/signups', { days });

export const getBusinessesBy = (dimension: 'categories' | 'cities') => get<{ name: string; value: number }[]>(`/admin/dashboard/${dimension}`);

// Comptes

export const getAccounts = (query: PageQuery & { search?: string; role?: AdminAccount['role']; status?: 'ACTIVE' | 'SUSPENDED' }) =>
    get<PageResponse<AdminAccount>>('/admin/users', { ...query });

export const suspendAccount = (id: string, reason: string) => post(`/admin/users/${id}/suspend`, { reason });

export const reactivateAccount = (id: string) => post(`/admin/users/${id}/reactivate`);

// Entreprises

export const getBusinesses = (query: PageQuery & { search?: string; status?: string; verified?: boolean }) =>
    get<PageResponse<AdminBusiness>>('/admin/organizations', { ...query });

export const suspendBusiness = (id: string, reason: string) => post(`/admin/organizations/${id}/suspend`, { reason });

export const reactivateBusiness = (id: string) => post(`/admin/organizations/${id}/reactivate`);

export const setBusinessVerified = (id: string, verified: boolean) =>
    (verified ? post : del)(`/admin/organizations/${id}/verify`);

/** S'ajoute à la mise en avant en cours. */
export const featureBusiness = (id: string, days: number) => post(`/admin/organizations/${id}/boost`, { days });

// Pièces de vérification

export const getDocuments = (query: PageQuery & { status: VerificationDocument['status'] | 'ALL' }) =>
    get<PageResponse<VerificationDocument>>('/admin/verifications', { ...query });

/** L'entreprise reçoit aussitôt le badge « vérifiée ». */
export const approveDocument = (id: string) => post(`/admin/verifications/${id}/approve`);

export const rejectDocument = (id: string, reason: string) => post(`/admin/verifications/${id}/reject`, { reason });

// Avis signalés

export const getReports = (query: PageQuery & { status: ReviewReport['status'] | 'ALL' }) =>
    get<PageResponse<ReviewReport>>('/admin/reports', { ...query });

/** La décision vaut pour tous les signalements en attente du même avis. */
export const decideReport = (id: string, action: ReportDecision, notes?: string) => post(`/admin/reports/${id}/resolve`, { action, notes });

// Catégories

/** Toutes, y compris celles que le site n'affiche pas. */
export const getAllCategories = () => get<AdminCategory[]>('/admin/categories');

export const saveCategory = (id: string | undefined, data: CategoryInput) =>
    id ? put<AdminCategory>(`/admin/categories/${id}`, data) : post<AdminCategory>('/admin/categories', data);

export const deleteCategory = (id: string) => del(`/admin/categories/${id}`);
