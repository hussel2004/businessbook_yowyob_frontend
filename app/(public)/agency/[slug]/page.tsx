import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import AgencyPageClient from './client';

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('business'))('branchPage') };
}

export default function AgencyPage({ params }: { params: { slug: string } }) {
    return <AgencyPageClient slug={params.slug} />;
}
