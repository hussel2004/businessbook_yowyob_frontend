'use client';

import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { errorMessage } from '@/lib/api/client';

interface ActionOptions<V, R> {
    /** Données à relire une fois l'action faite */
    refresh?: QueryKey[];
    /** Confirmation affichée */
    done?: string | ((result: R, value: V) => string);
    onDone?: (result: R, value: V) => void;
}

/** Une action de gestion : la faire, relire ce qui en dépend, confirmer. En cas d'échec, dire pourquoi. */
export function useAction<V = void, R = unknown>(run: (value: V) => Promise<R>, { refresh = [], done, onDone }: ActionOptions<V, R> = {}) {
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: run,
        onSuccess: (result, value) => {
            for (const queryKey of refresh) queryClient.invalidateQueries({ queryKey });
            if (done) toast.success(typeof done === 'string' ? done : done(result, value));
            onDone?.(result, value);
        },
        onError: (e) => toast.error(errorMessage(e, tCommon('error'))),
    });
}
