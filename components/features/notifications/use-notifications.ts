'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { errorMessage } from '@/lib/api/client';
import { deleteNotification, getUnreadNotificationCount, markAllNotificationsAsRead, markNotificationAsRead } from '@/lib/api/notifications';
import { useAuthStore } from '@/lib/auth/auth-store';

export const notificationsKey = ['notifications'];

export function useUnreadNotifications() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return useQuery({
        queryKey: [...notificationsKey, 'unread'],
        queryFn: getUnreadNotificationCount,
        enabled: isAuthenticated,
        refetchInterval: 60_000,
    }).data ?? 0;
}

/** Lire, tout lire, supprimer : la cloche et la page restent d'accord. */
export function useNotificationActions() {
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    const options = {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: notificationsKey }); },
        onError: (e: unknown) => { toast.error(errorMessage(e, tCommon('error'))); },
    };
    return {
        read: useMutation({ mutationFn: markNotificationAsRead, ...options }),
        readAll: useMutation({ mutationFn: markAllNotificationsAsRead, ...options }),
        remove: useMutation({ mutationFn: deleteNotification, ...options }),
    };
}
