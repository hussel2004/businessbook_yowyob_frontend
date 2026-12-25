'use client';

import Link from 'next/link';
import {
    Bell,
    Building2,
    ClipboardList,
    Lightbulb,
    MessageSquare,
    Newspaper,
    ShieldCheck,
    Star,
    Tag,
    Users,
    type LucideIcon,
} from 'lucide-react';
import { useFormat } from '@/lib/hooks/use-format';
import { cn } from '@/lib/utils/cn';
import { safeRedirect } from '@/lib/utils/links';
import type { Notification } from '@/types/notification';

const ICONS: [string, LucideIcon][] = [
    ['order', ClipboardList],
    ['review', Star],
    ['inquiry', MessageSquare],
    ['suggestion', Lightbulb],
    ['verification', ShieldCheck],
    ['member', Users],
    ['organization', Building2],
    ['promotion', Tag],
    ['post', Newspaper],
];

interface NotificationItemProps {
    notification: Notification;
    /** Ouvrir une notification la marque comme lue */
    onOpen: () => void;
    actions?: React.ReactNode;
    className?: string;
}

/** Une notification ; toute la ligne mène à ce dont elle parle. */
export function NotificationItem({ notification, onOpen, actions, className }: NotificationItemProps) {
    const f = useFormat();
    const Icon = ICONS.find(([start]) => notification.type.startsWith(start))?.[1] ?? Bell;
    const content = (
        <>
            <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', notification.isRead ? 'text-muted-foreground' : 'text-primary')} aria-hidden />
            <span className="min-w-0 flex-1">
                <span className={cn('block break-words text-sm', notification.isRead ? 'font-medium' : 'font-bold')}>{notification.title}</span>
                {notification.body && <span className="line-clamp-2 break-words text-sm text-muted-foreground">{notification.body}</span>}
                <span className="text-xs text-muted-foreground">{f.ago(notification.createdAt)}</span>
            </span>
        </>
    );
    return (
        <div className={cn('flex items-start gap-1 transition-colors', !notification.isRead && 'bg-primary/5', className)}>
            {notification.actionUrl
                ? <Link href={safeRedirect(notification.actionUrl)} onClick={onOpen} className="flex min-w-0 flex-1 gap-3 p-4 hover:bg-accent/50">{content}</Link>
                : <div className="flex min-w-0 flex-1 gap-3 p-4">{content}</div>}
            {actions}
        </div>
    );
}
