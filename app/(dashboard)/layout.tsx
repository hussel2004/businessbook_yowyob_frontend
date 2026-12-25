'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { DashboardSidebar } from '@/components/layout/sidebars/dashboard-sidebar';
import { DashboardHeader } from '@/components/layout/headers/dashboard-header';
import { AccountNotices } from '@/components/features/dashboard/account-notices';
import { Spinner } from '@/components/ui/spinner';
import { useUIStore } from '@/lib/stores/ui-store';
import { useAuthStore } from '@/lib/auth/auth-store';
import { cn } from '@/lib/utils/cn';

/** Espace connecté, commun aux clients, aux employés et aux commerçants. Les droits sur une entreprise sont vérifiés par le serveur. */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { sidebarCollapsed, mobileNavOpen, closeMobileUI } = useUIStore();
    const { isAuthenticated, isLoading, sessionExpired } = useAuthStore();
    const router = useRouter();
    const t = useTranslations('common');

    const wasSignedIn = useRef(false);
    if (isAuthenticated) wasSignedIn.current = true;

    useEffect(() => {
        if (isLoading || isAuthenticated) return;
        // Après une déconnexion voulue, la personne suivante n'a pas à arriver sur cette page
        const signedOut = wasSignedIn.current && !sessionExpired;
        const here = window.location.pathname + window.location.search;
        router.replace(signedOut ? '/login' : `/login?redirect=${encodeURIComponent(here)}`);
    }, [isAuthenticated, isLoading, router, sessionExpired]);

    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center gap-3 text-muted-foreground" role="status">
                <Spinner /> {t('loading')}
            </div>
        );
    }
    if (!isAuthenticated) return null;

    return (
        <div className="flex min-h-screen bg-background">
            <DashboardSidebar />
            {mobileNavOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={closeMobileUI} />}
            <div
                className={cn(
                    'flex min-w-0 flex-1 flex-col transition-all duration-300 ease-in-out',
                    sidebarCollapsed ? 'md:pl-[70px]' : 'md:pl-64'
                )}
            >
                <DashboardHeader />
                <main className="flex-1 p-4 md:p-8">
                    <div className="mx-auto max-w-6xl space-y-6">
                        <AccountNotices />
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
