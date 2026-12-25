'use client';

import { useQuery } from '@tanstack/react-query';
import { getAdminStats } from '@/lib/api/admin';

/** Chiffres de la plateforme, dont ce qui attend une décision. */
export function useAdminStats(enabled = true) {
    return useQuery({ queryKey: ['admin', 'stats'], queryFn: getAdminStats, enabled, refetchInterval: 60_000 });
}
