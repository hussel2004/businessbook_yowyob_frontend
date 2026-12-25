import { del, get, post } from './client';
import { ENDPOINTS } from './endpoints';
import type { Notification } from '@/types/notification';

export const getNotifications = (page: number, size: number) => get<Notification[]>(ENDPOINTS.NOTIFICATIONS.BASE, { page, size });

export const getUnreadNotificationCount = () => get<{ count: number }>(ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT).then((r) => r.count);

export const markNotificationAsRead = (id: string) => post<Notification>(ENDPOINTS.NOTIFICATIONS.READ(id));

export const markAllNotificationsAsRead = () => post<number>(ENDPOINTS.NOTIFICATIONS.READ_ALL);

export const deleteNotification = (id: string) => del(ENDPOINTS.NOTIFICATIONS.BY_ID(id));
