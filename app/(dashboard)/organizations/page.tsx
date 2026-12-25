'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Building2, Plus } from 'lucide-react';

import { MyBusinessCard } from '@/components/features/organizations/my-business-card';
import { PageTitle } from '@/components/layout/page-title';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useMyOrganizations } from '@/lib/hooks/use-my-organizations';

export default function OrganizationsPage() {
    const t = useTranslations('organizations');
    const tCommon = useTranslations('common');
    const { data: organizations, isLoading, isError, refetch } = useMyOrganizations();
    const add = (
        <Link href="/organizations/create" className={buttonVariants()}>
            <Plus className="mr-2 h-4 w-4" aria-hidden /> {t('addBusiness')}
        </Link>
    );

    return (
        <div className="space-y-6">
            <PageTitle title={t('title')} description={t('subtitle')} action={!!organizations?.length && add} />
            {isLoading ? <Skeleton className="h-40 rounded-xl" />
                : isError ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                    : !organizations?.length ? <EmptyState icon={Building2} title={t('emptyTitle')} description={t('emptyDescription')} action={add} />
                        : <div className="grid gap-3 md:grid-cols-2">{organizations.map((o) => <MyBusinessCard key={o.id} organization={o} />)}</div>}
        </div>
    );
}
