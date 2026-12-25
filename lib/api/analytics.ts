import { apiClient, get } from './client';
import { ENDPOINTS } from './endpoints';
import type { StatisticsDay, StatisticsSummary } from '@/types/analytics';

/** Les derniers jours, aujourd'hui compris. */
export function lastDays(days: number): string[] {
    const today = new Date();
    return Array.from({ length: days }, (_, i) => {
        const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - i), 12);
        return day.toISOString().slice(0, 10);
    });
}

const period = (days: number) => {
    const range = lastDays(days);
    return { startDate: range[0], endDate: range[range.length - 1] };
};

export const getStatistics = (orgId: string, days: number) =>
    get<StatisticsSummary>(ENDPOINTS.ANALYTICS.ORGANIZATION(orgId), period(days));

export const getDailyStatistics = (orgId: string, days: number) =>
    get<StatisticsDay[]>(ENDPOINTS.ANALYTICS.DAILY(orgId), period(days));

export type ClickType = 'phone' | 'website' | 'whatsapp' | 'directions' | 'email' | 'share';

/** Compte la visite d'une fiche ou la lecture d'un article. */
export async function trackView(targetType: 'organization' | 'post', targetId: string, sessionId?: string): Promise<void> {
    await apiClient.post(ENDPOINTS.ANALYTICS.VIEW, {
        targetType,
        targetId,
        sessionId,
        referrer: document.referrer || undefined,
    });
}

/** Compte un appel, une ouverture de site, un itinéraire… */
export async function trackClick(type: ClickType, organizationId: string, sessionId?: string): Promise<void> {
    await apiClient.post(ENDPOINTS.ANALYTICS.CLICK(type), { targetType: 'organization', targetId: organizationId, sessionId });
}
