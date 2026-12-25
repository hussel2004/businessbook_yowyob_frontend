'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ShieldAlert } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { selectIsAdmin, useAuthStore } from '@/lib/auth/auth-store';

/** Administration de la plateforme. Le serveur refuse de toute façon ces données aux autres comptes. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const t = useTranslations('admin');
    if (useAuthStore(selectIsAdmin)) return children;
    return (
        <EmptyState
            icon={ShieldAlert}
            title={t('reserved')}
            description={t('reservedText')}
            action={<Link href="/dashboard" className={buttonVariants()}>{t('back')}</Link>}
        />
    );
}
