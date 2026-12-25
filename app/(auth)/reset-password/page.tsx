import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { ResetPasswordForm } from '@/components/features/auth/reset-password-form';

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('auth'))('resetTitle') };
}

export default function Page() {
    return <Suspense><ResetPasswordForm /></Suspense>;
}
