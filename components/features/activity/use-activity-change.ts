'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { errorMessage } from '@/lib/api/client';
import type { ManagedActivity } from '@/types/activity';

export const managedActivityKey = (orgId: string) => ['managed-activity', orgId];

/**
 * Enregistre un réglage de l'activité, puis rafraîchit la page de réglages et ce que voient les visiteurs. Le
 * serveur renvoie le plus souvent l'activité à jour ; sinon on la relit.
 */
export function useActivityChange<V>(orgId: string, change: (value: V) => Promise<unknown>, done: string) {
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: change,
        onSuccess: (result) => {
            const updated = result as Partial<ManagedActivity> | undefined;
            if (updated?.kinds && 'engineAvailable' in updated) queryClient.setQueryData(managedActivityKey(orgId), updated);
            else queryClient.invalidateQueries({ queryKey: managedActivityKey(orgId) });
            queryClient.invalidateQueries({ queryKey: ['activity', orgId] });
            toast.success(done);
        },
        onError: (e) => toast.error(errorMessage(e, tCommon('error'))),
    });
}
