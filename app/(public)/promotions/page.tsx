import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import PromotionsPage from './client';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('promotions');
    return { title: t('title'), description: t('text') };
}

export default PromotionsPage;
