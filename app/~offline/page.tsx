import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { FullPageMessage } from '@/components/layout/full-page-message';
import { buttonVariants } from '@/components/ui/button-variants';

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslations('pageMessage'))('offline') };
}

/** Affichée à la place d'une page que le navigateur ne peut pas charger. Son lien vide recharge cette page, même sans JavaScript. */
export default async function OfflinePage() {
    const t = await getTranslations('pageMessage');
    return (
        <FullPageMessage title={t('offline')} text={t('offlineText')}>
            <a href="" className={buttonVariants()}>{t('retry')}</a>
        </FullPageMessage>
    );
}
