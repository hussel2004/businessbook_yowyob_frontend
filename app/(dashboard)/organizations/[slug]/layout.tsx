'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Building2, Lock, TriangleAlert } from 'lucide-react';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';

/** Pages ouvertes à toute l'équipe ; les autres demandent un rôle de responsable. */
const TEAM_PAGES = ['', 'orders', 'inquiries', 'team'];

export default function OrganizationLayout({ children }: { children: React.ReactNode }) {
    const t = useTranslations('orgNav');
    const section = usePathname().split('/')[3] ?? '';
    const { organization, isLoading, canEdit } = useCurrentOrganization();

    if (isLoading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-10 w-64" />
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }
    if (!organization) {
        return (
            <EmptyState
                icon={Building2}
                title={t('notMineTitle')}
                description={t('notMineText')}
                action={<Link href="/organizations" className={buttonVariants()}>{t('seeMine')}</Link>}
            />
        );
    }
    if (!canEdit && !TEAM_PAGES.includes(section)) {
        return <EmptyState icon={Lock} title={t('managersOnlyTitle')} description={t('managersOnlyText')} />;
    }

    return (
        <div className="space-y-6">
            {organization.status?.toLowerCase() === 'suspended' && (
                <div role="alert" className="flex gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
                    <TriangleAlert className="h-5 w-5 shrink-0 text-destructive" aria-hidden />
                    <div>
                        <p className="font-semibold">{t('suspendedTitle')}</p>
                        <p className="text-muted-foreground">{t('suspendedText')}</p>
                    </div>
                </div>
            )}
            {children}
        </div>
    );
}
