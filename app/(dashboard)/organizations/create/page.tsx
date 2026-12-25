'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';

import { OrganizationForm } from '@/components/features/organization/organization-form';
import { PageTitle } from '@/components/layout/page-title';

export default function CreateOrganizationPage() {
    const t = useTranslations('organizationForm');
    const router = useRouter();
    return (
        <div className="space-y-6">
            <PageTitle title={t('createTitle')} description={t('createText')} />
            <OrganizationForm onSaved={(created) => { toast.success(t('created')); router.push(`/organizations/${created.slug}`); }} />
        </div>
    );
}
