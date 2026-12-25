import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
    const t = await getTranslations('footer');
    return (
        <div className="flex min-h-screen flex-col bg-muted/40">
            <header className="container-wrapper flex items-center justify-between py-5">
                <Logo />
                <div className="flex items-center gap-1">
                    <LanguageSwitcher />
                    <ThemeToggle />
                </div>
            </header>
            <main className="container-wrapper flex flex-1 items-start justify-center py-6 sm:items-center">
                <div className="w-full max-w-md rounded-xl border bg-card p-6 sm:p-8">{children}</div>
            </main>
            <footer className="container-wrapper flex flex-wrap items-center justify-center gap-x-5 gap-y-2 py-6 text-sm text-muted-foreground">
                <Link href="/terms" className="hover:text-foreground">{t('terms')}</Link>
                <Link href="/privacy" className="hover:text-foreground">{t('privacy')}</Link>
                <Link href="/contact" className="hover:text-foreground">{t('contact')}</Link>
            </footer>
        </div>
    );
}
