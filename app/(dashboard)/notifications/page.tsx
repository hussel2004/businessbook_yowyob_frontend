'use client';

import { useTranslations } from 'next-intl';
import { NotificationList } from '@/components/features/notifications/notification-list';
import { useNotificationActions, useUnreadNotifications } from '@/components/features/notifications/use-notifications';
import { PageTitle } from '@/components/layout/page-title';
import { Button } from '@/components/ui/button';

export default function NotificationsPage() {
    const t = useTranslations('notifications');
    const unread = useUnreadNotifications();
    const { readAll } = useNotificationActions();
    return (
        <div className="space-y-6">
            <PageTitle
                title={t('title')}
                description={t('unread', { count: unread })}
                action={unread > 0 && <Button variant="outline" isLoading={readAll.isPending} onClick={() => readAll.mutate()}>{t('readAll')}</Button>}
            />
            <NotificationList />
        </div>
    );
}
