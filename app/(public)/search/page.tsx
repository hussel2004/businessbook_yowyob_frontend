import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import SearchPage from './client';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('search');
    return { title: t('title'), description: t('description') };
}

export default SearchPage;
