'use client';

import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { MailCheck } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { requestPasswordReset, resendConfirmation } from '@/lib/api/auth';
import { errorMessage } from '@/lib/api/client';
import { isEmail } from '@/lib/utils/account';
import { AuthHeading } from './auth-heading';

const SEND = { forgot: requestPasswordReset, resend: resendConfirmation };

/**
 * Demande d'un lien par e-mail, pour un nouveau mot de passe ou pour confirmer l'adresse. La réponse ne dit jamais si
 * l'adresse est connue.
 */
export function EmailLinkForm({ purpose }: { purpose: keyof typeof SEND }) {
    const t = useTranslations('auth');
    const tCommon = useTranslations('common');
    const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { email: '' } });
    const send = useMutation({ mutationFn: ({ email }: { email: string }) => SEND[purpose](email.trim()) });

    if (send.isSuccess) {
        return (
            <>
                <AuthHeading icon={MailCheck} title={t('sentTitle')}>
                    {t.rich(`${purpose}Sent`, {
                        email: send.variables.email.trim(),
                        b: (chunks) => <strong className="font-medium text-foreground">{chunks}</strong>,
                    })}
                </AuthHeading>
                <div className="space-y-2">
                    <Link href="/login" className={buttonVariants({ fullWidth: true })}>{t('backToSignIn')}</Link>
                    <Button variant="ghost" fullWidth onClick={() => send.reset()}>{t('otherAddress')}</Button>
                </div>
            </>
        );
    }

    return (
        <>
            <AuthHeading title={t(`${purpose}Title`)}>{t(`${purpose}Text`)}</AuthHeading>
            <form onSubmit={handleSubmit((values) => send.mutate(values))} className="space-y-5" noValidate>
                {send.error && <Alert variant="error"><AlertDescription>{errorMessage(send.error, tCommon('error'))}</AlertDescription></Alert>}
                <Field id="email" label={t('email')} error={errors.email?.message}>
                    <Input id="email" type="email" autoComplete="email" {...register('email', { validate: (v) => isEmail(v) || t('emailInvalid') })} />
                </Field>
                <Button type="submit" fullWidth isLoading={send.isPending}>{t('sendLink')}</Button>
                <p className="text-center text-sm">
                    <Link href="/login" className="font-medium text-primary hover:underline">{t('backToSignIn')}</Link>
                </p>
            </form>
        </>
    );
}
