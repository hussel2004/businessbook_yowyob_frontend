import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import MapPage from './client';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('search');
    return { title: t('mapTitle'), description: t('description') };
}

export default MapPage;
