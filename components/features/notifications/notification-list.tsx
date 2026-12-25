'use client';

import { useTranslations } from 'next-intl';
import { Bell, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { getNotifications } from '@/lib/api/notifications';
import { usePagedList } from '@/lib/hooks/use-paged-list';
import { NotificationItem } from './notification-item';
import { notificationsKey, useNotificationActions } from './use-notifications';

export function NotificationList() {
    const t = useTranslations('notifications');
    const tCommon = useTranslations('common');
    const { items, isLoading, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = usePagedList([...notificationsKey, 'all'], getNotifications);
    const { read, remove } = useNotificationActions();

    if (isLoading) return <Skeleton className="h-64 rounded-xl" />;
    if (isError) return <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />;
    if (items.length === 0) return <EmptyState icon={Bell} title={t('none')} description={t('noneText')} />;

    return (
        <div className="space-y-4">
            <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                {items.map((notification) => (
                    <li key={notification.id}>
                        <NotificationItem
                            notification={notification}
                            onOpen={() => { if (!notification.isRead) read.mutate(notification.id); }}
                            actions={
                                <Button variant="ghost" size="icon" className="m-2 shrink-0" disabled={remove.isPending} onClick={() => remove.mutate(notification.id)} aria-label={t('remove', { title: notification.title })}>
                                    <X className="h-4 w-4" />
                                </Button>
                            }
                        />
                    </li>
                ))}
            </ul>
            {hasNextPage && <Button variant="outline" className="w-full" isLoading={isFetchingNextPage} onClick={() => fetchNextPage()}>{tCommon('seeMore')}</Button>}
        </div>
    );
}
