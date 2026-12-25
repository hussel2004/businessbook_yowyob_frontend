'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { CircleCheck, Unlink } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { confirmEmail } from '@/lib/api/auth';
import { ApiException } from '@/lib/api/client';
import { AuthHeading } from './auth-heading';

/** Confirme l'adresse à l'ouverture du lien reçu par e-mail. Une requête, pas un effet : le jeton ne sert qu'une fois. */
export function VerifyEmail() {
    const t = useTranslations('auth');
    const tCommon = useTranslations('common');
    const token = useSearchParams().get('token');
    const { isSuccess, isError, error, refetch, isFetching } = useQuery({
        queryKey: ['confirm-email', token],
        queryFn: () => confirmEmail(token!).then(() => true),
        enabled: !!token,
        retry: false,
        staleTime: Infinity,
        refetchOnReconnect: false,
    });
    const unreachable = error instanceof ApiException && (error.status === 0 || error.status >= 500);

    if (isSuccess) {
        return (
            <>
                <AuthHeading icon={CircleCheck} title={t('verified')}>{t('verifiedText')}</AuthHeading>
                <Link href="/login" className={buttonVariants({ fullWidth: true })}>{tCommon('signIn')}</Link>
            </>
        );
    }
    if (unreachable && !isFetching) {
        return (
            <>
                <AuthHeading icon={Unlink} title={t('notVerified')}>{error.message}</AuthHeading>
                <button type="button" onClick={() => refetch()} className={buttonVariants({ fullWidth: true })}>{tCommon('retry')}</button>
            </>
        );
    }
    if (!token || (isError && !isFetching)) {
        return (
            <>
                <AuthHeading icon={Unlink} title={t('linkExpired')}>{t('verifyExpiredText')}</AuthHeading>
                <div className="space-y-2">
                    <Link href="/login" className={buttonVariants({ fullWidth: true })}>{tCommon('signIn')}</Link>
                    <Link href="/resend-verification" className={buttonVariants({ variant: 'ghost', fullWidth: true })}>{t('resendTitle')}</Link>
                </div>
            </>
        );
    }
    return <div className="flex items-center justify-center gap-3 py-8 text-muted-foreground" role="status"><Spinner /> {t('verifying')}</div>;
}
