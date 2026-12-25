import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import CategoriesPage from './client';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('categories');
    return { title: t('pageTitle'), description: t('pageSubtitle') };
}

export default CategoriesPage;
