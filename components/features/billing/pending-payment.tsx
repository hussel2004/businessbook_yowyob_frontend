'use client';

import { useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { ExternalLink } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { errorMessage } from '@/lib/api/client';
import type { PaymentStatus } from '@/lib/api/billing';
import { safeExternalUrl } from '@/lib/utils/links';

interface PendingPaymentProps {
    /** Page de l'opérateur, connue seulement juste après la commande */
    payUrl?: string | null;
    /** Fait relire l'état du paiement par le serveur */
    check: () => Promise<PaymentStatus>;
    onSettled: (status: PaymentStatus) => void;
}

/**
 * Paiement commencé mais pas confirmé. L'opérateur ne ramène pas sur le site : on relit donc l'état à l'affichage,
 * à chaque retour sur l'onglet, et à la demande. Juste après la commande, on le relit aussi régulièrement :
 * la personne peut valider sur son téléphone sans quitter cette page.
 */
export function PendingPayment({ payUrl, check, onSettled }: PendingPaymentProps) {
    const t = useTranslations('payment');
    const verify = useMutation({
        mutationFn: (_ask: { quiet: boolean }) => check(),
        onSuccess: (status, { quiet }) => {
            if (status !== 'PENDING') onSettled(status);
            else if (!quiet) toast(t('stillPending'));
        },
        onError: (e, { quiet }) => {
            if (!quiet) toast.error(errorMessage(e, t('checkFailed')));
        },
    });
    const { mutate } = verify;
    const justOrdered = !!payUrl;
    useEffect(() => {
        const checkQuietly = () => { if (!document.hidden) mutate({ quiet: true }); };
        checkQuietly();
        window.addEventListener('focus', checkQuietly);
        document.addEventListener('visibilitychange', checkQuietly);
        const timer = justOrdered ? setInterval(checkQuietly, 10_000) : undefined;
        return () => {
            window.removeEventListener('focus', checkQuietly);
            document.removeEventListener('visibilitychange', checkQuietly);
            clearInterval(timer);
        };
    }, [mutate, justOrdered]);

    return (
        <div className="space-y-3 rounded-lg border border-warning/40 bg-warning-50 p-4 text-sm dark:bg-warning/10">
            <p className="font-semibold">{t('waitingTitle')}</p>
            <p>{t(payUrl ? 'waitingPage' : 'waitingText')}</p>
            <div className="flex flex-wrap gap-2">
                {payUrl && (
                    <a href={safeExternalUrl(payUrl)} target="_blank" rel="noopener noreferrer" className={buttonVariants()}>
                        {t('openPage')} <ExternalLink className="ml-2 h-4 w-4" aria-hidden />
                    </a>
                )}
                <Button variant="outline" onClick={() => mutate({ quiet: false })} isLoading={verify.isPending && !verify.variables.quiet}>
                    {t('check')}
                </Button>
            </div>
        </div>
    );
}
