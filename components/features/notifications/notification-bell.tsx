'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Bell } from 'lucide-react';
import { DropdownContent, DropdownItem, DropdownMenu, DropdownTrigger } from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { getNotifications } from '@/lib/api/notifications';
import { NotificationItem } from './notification-item';
import { notificationsKey, useNotificationActions, useUnreadNotifications } from './use-notifications';

export function NotificationBell() {
    const t = useTranslations('notifications');
    const unread = useUnreadNotifications();
    return (
        <DropdownMenu>
            <DropdownTrigger hideIcon className="relative h-10 w-10 hover:bg-accent" aria-label={t('bell', { count: unread })}>
                <Bell className="h-5 w-5" aria-hidden />
                {unread > 0 && (
                    <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-semibold tabular-nums text-destructive-foreground" aria-hidden>
                        {unread > 9 ? '9+' : unread}
                    </span>
                )}
            </DropdownTrigger>
            <DropdownContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
                <Latest />
                <DropdownItem asChild className="justify-center rounded-none border-t py-3 font-medium text-primary">
                    <Link href="/notifications">{t('seeAll')}</Link>
                </DropdownItem>
            </DropdownContent>
        </DropdownMenu>
    );
}

/** Les dernières, lues seulement quand on ouvre la cloche. */
function Latest() {
    const t = useTranslations('notifications');
    const { data, isLoading } = useQuery({ queryKey: [...notificationsKey, 'latest'], queryFn: () => getNotifications(0, 5), staleTime: 0 });
    const { read } = useNotificationActions();
    if (isLoading) return <Skeleton className="m-4 h-24" />;
    if (!data?.length) return <p className="p-6 text-center text-sm text-muted-foreground">{t('none')}</p>;
    return (
        <ul className="max-h-[60vh] divide-y overflow-y-auto">
            {data.map((notification) => (
                <li key={notification.id}>
                    <NotificationItem notification={notification} onOpen={() => { if (!notification.isRead) read.mutate(notification.id); }} />
                </li>
            ))}
        </ul>
    );
}
