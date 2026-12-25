import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FullPageMessage } from '@/components/layout/full-page-message';
import { buttonVariants } from '@/components/ui/button-variants';

export default async function NotFound() {
    const t = await getTranslations('pageMessage');
    return (
        <FullPageMessage title={t('notFound')} text={t('notFoundText')}>
            <Link href="/search" className={buttonVariants()}>{t('search')}</Link>
            <Link href="/" className={buttonVariants({ variant: 'outline' })}>{t('home')}</Link>
        </FullPageMessage>
    );
}
