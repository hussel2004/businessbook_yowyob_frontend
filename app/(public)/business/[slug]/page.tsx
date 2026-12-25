import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getAssetUrl } from '@/lib/api/endpoints';
import { getOrganizationBySlug } from '@/lib/api/public';
import BusinessPageClient from './client';

interface Props {
    params: { slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    try {
        const org = await getOrganizationBySlug(params.slug);
        const title = org.longName;
        const description = org.tagline || org.description?.slice(0, 160) || (await getTranslations('meta'))('description');
        const images = org.coverImageUrl || org.logoUrl ? [getAssetUrl(org.coverImageUrl || org.logoUrl)!] : undefined;
        return { title, description, openGraph: { title, description, images, type: 'website' }, twitter: { card: 'summary_large_image', title, description, images } };
    } catch {
        // Fiche supprimée ou suspendue : la page l'explique, les moteurs de recherche n'ont pas à la retenir
        return { robots: { index: false } };
    }
}

export default function BusinessPage({ params }: Props) {
    return <BusinessPageClient params={params} />;
}
