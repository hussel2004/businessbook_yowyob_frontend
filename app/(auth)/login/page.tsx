import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { LoginForm } from '@/components/features/auth/login-form';

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('auth'))('signInTitle') };
}

export default function Page() {
    return <Suspense><LoginForm /></Suspense>;
}
