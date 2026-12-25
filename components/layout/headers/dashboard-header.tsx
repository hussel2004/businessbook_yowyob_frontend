'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Menu } from 'lucide-react';
import { NotificationBell } from '@/components/features/notifications/notification-bell';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getAssetUrl } from '@/lib/api/endpoints';
import { useAuthStore } from '@/lib/auth/auth-store';
import { useUIStore } from '@/lib/stores/ui-store';

export function DashboardHeader() {
    const t = useTranslations('sidebar');
    const { toggleMobileNav, toggleSidebarCollapsed, sidebarCollapsed } = useUIStore();
    const user = useAuthStore((s) => s.user);
    const name = user?.displayName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || '';

    return (
        <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-2 border-b bg-background px-4 md:px-6">
            <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="md:hidden" onClick={toggleMobileNav} aria-label={t('openMenu')}>
                    <Menu className="h-6 w-6" />
                </Button>
                {sidebarCollapsed && (
                    <Button variant="ghost" size="icon" className="hidden md:flex" onClick={toggleSidebarCollapsed} aria-label={t('expand')}>
                        <Menu className="h-5 w-5" />
                    </Button>
                )}
                <div className="md:hidden"><Logo iconOnly /></div>
            </div>
            <div className="flex items-center gap-1 sm:gap-3">
                <NotificationBell />
                <LanguageSwitcher />
                <ThemeToggle />
                <Link href="/profile" className="flex items-center gap-3 rounded-lg p-1 transition-colors hover:bg-accent sm:ml-1" title={t('profile')}>
                    <span className="hidden max-w-48 truncate text-sm font-medium md:block">{name}</span>
                    <Avatar src={getAssetUrl(user?.avatarUrl)} name={name} />
                </Link>
            </div>
        </header>
    );
}
