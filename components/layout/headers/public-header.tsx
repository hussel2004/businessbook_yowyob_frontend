'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Menu, Search, X } from 'lucide-react';

import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Button, buttonVariants } from '@/components/ui/button';
import { useAuthStore } from '@/lib/auth/auth-store';
import { cn } from '@/lib/utils/cn';

/** En-tête du site public. Tant que la session n'est pas relue, il ne propose ni connexion ni espace. */
export function PublicHeader() {
    const t = useTranslations('nav');
    const pathname = usePathname();
    const [menuOpen, setMenuOpen] = useState(false);
    const { isAuthenticated, isLoading } = useAuthStore();
    const closeMenu = () => setMenuOpen(false);

    const links = (
        [['home', '/'], ['explore', '/search'], ['categories', '/categories'], ['promotions', '/promotions']] as const
    ).map(([label, href]) => (
        <Link
            key={href}
            href={href}
            onClick={closeMenu}
            aria-current={pathname === href ? 'page' : undefined}
            className={cn('py-2 text-sm font-medium transition-colors hover:text-primary', pathname === href ? 'text-foreground' : 'text-muted-foreground')}
        >
            {t(label)}
        </Link>
    ));
    const account = isLoading ? null : isAuthenticated ? (
        <Link href="/dashboard" onClick={closeMenu} className={buttonVariants()}>{t('myDashboard')}</Link>
    ) : (
        <>
            <Link href="/login" onClick={closeMenu} className={buttonVariants({ variant: 'ghost' })}>{t('login')}</Link>
            <Link href="/register" onClick={closeMenu} className={buttonVariants()}>{t('register')}</Link>
        </>
    );

    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/90 backdrop-blur-md">
            <div className="container-wrapper flex h-16 items-center justify-between gap-3">
                <div className="flex items-center gap-8">
                    <Logo />
                    <nav aria-label={t('main')} className="hidden items-center gap-6 md:flex">{links}</nav>
                </div>
                <div className="flex items-center gap-1 sm:gap-2">
                    <Link href="/search" aria-label={t('searchLabel')} className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'hidden sm:flex')}>
                        <Search className="h-5 w-5" />
                    </Link>
                    <LanguageSwitcher />
                    <ThemeToggle />
                    <div className="hidden items-center gap-2 md:flex">{account}</div>
                    <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={t(menuOpen ? 'closeMenu' : 'openMenu')}>
                        {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                    </Button>
                </div>
            </div>
            {menuOpen && (
                <div id="mobile-menu" className="border-t bg-background p-4 md:hidden">
                    <nav aria-label={t('main')} className="flex flex-col">{links}</nav>
                    <div className="mt-3 flex flex-col gap-2 border-t pt-4">{account}</div>
                </div>
            )}
        </header>
    );
}
