import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { VerifyEmail } from '@/components/features/auth/verify-email';

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('auth'))('verifying') };
}

export default function Page() {
    return <Suspense><VerifyEmail /></Suspense>;
}
