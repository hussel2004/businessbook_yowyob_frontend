import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { RegisterForm } from '@/components/features/auth/register-form';

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('auth'))('registerTitle') };
}

export default function Page() {
    return <Suspense><RegisterForm /></Suspense>;
}
