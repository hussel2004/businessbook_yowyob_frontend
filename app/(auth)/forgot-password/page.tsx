import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { EmailLinkForm } from '@/components/features/auth/email-link-form';

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('auth'))('forgotTitle') };
}

export default function Page() {
    return <EmailLinkForm purpose="forgot" />;
}
