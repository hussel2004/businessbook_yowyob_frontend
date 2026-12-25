'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { FullPageMessage } from '@/components/layout/full-page-message';
import { Button, buttonVariants } from '@/components/ui/button';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    const t = useTranslations('pageMessage');
    useEffect(() => console.error(error), [error]);
    return (
        <FullPageMessage title={t('broken')} text={t('brokenText')}>
            <Button onClick={reset}>{t('retry')}</Button>
            {/* Lien simple : la page se recharge entièrement, au lieu de garder l'état en erreur */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className={buttonVariants({ variant: 'outline' })}>{t('home')}</a>
        </FullPageMessage>
    );
}
