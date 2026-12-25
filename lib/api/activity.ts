import { get, post, put, del } from './client';
import type {
    ActivityRule,
    ActivityTemplate,
    EngineEvent,
    ManagedActivity,
    OpeningRange,
    OrderKind,
    PublicActivity,
    PublicApplication,
    RuleType,
    Slot,
} from '@/types/activity';

const activity = (orgId: string) => `/organizations/${orgId}/activity`;

// Visiteurs

export const getActivity = (orgId: string) => get<PublicActivity>(activity(orgId));

export const getSlots = (orgId: string, date: string, serviceId?: string) =>
    get<Slot[]>(`/organizations/${orgId}/slots`, { date, serviceId });

export const getApplications = (orgId: string) => get<PublicApplication[]>(`/organizations/${orgId}/applications`);

// Entreprise

export const getActivityTemplates = () => get<ActivityTemplate[]>('/activity/templates');

export const getManagedActivity = (orgId: string) => get<ManagedActivity>(`${activity(orgId)}/manage`);

export const getEngineEvents = (orgId: string) => get<EngineEvent[]>(`${activity(orgId)}/manage/traces`);

export const activateActivity = (orgId: string, template: string) =>
    post<ManagedActivity>(`${activity(orgId)}/activate`, { template });

export const setActivityPaused = (orgId: string, paused: boolean) =>
    put<ManagedActivity>(`${activity(orgId)}/status`, { paused });

export const setSchedule = (orgId: string, ranges: OpeningRange[]) =>
    put<ManagedActivity>(`${activity(orgId)}/schedule`, { ranges });

export const setOpenBooking = (orgId: string, openBooking: boolean) =>
    put<ManagedActivity>(`${activity(orgId)}/settings`, { openBooking });

export const addRule = (orgId: string, rule: { type: RuleType; kind: OrderKind; threshold: number; discount?: number }) =>
    post<ActivityRule>(`${activity(orgId)}/rules`, rule);

export const deleteRule = (orgId: string, ruleId: string) => del(`${activity(orgId)}/rules/${ruleId}`);

export const syncCatalog = (orgId: string) => post<ManagedActivity>(`${activity(orgId)}/sync`);

export const closeActivity = (orgId: string) => del(activity(orgId));
