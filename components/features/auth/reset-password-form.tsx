'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { CircleCheck, Unlink } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { resetPassword } from '@/lib/api/auth';
import { ApiException, errorMessage } from '@/lib/api/client';
import { isStrongPassword } from '@/lib/utils/account';
import { AuthHeading } from './auth-heading';
import { PasswordInput, PasswordRules } from './password-input';

/** Nouveau mot de passe, depuis le lien reçu par e-mail. */
export function ResetPasswordForm() {
    const t = useTranslations('auth');
    const tCommon = useTranslations('common');
    const token = useSearchParams().get('token');
    const { register, handleSubmit, watch, formState: { errors } } = useForm({ defaultValues: { password: '' } });
    const save = useMutation({ mutationFn: ({ password }: { password: string }) => resetPassword(token!, password) });

    const refused = save.error instanceof ApiException && save.error.code !== 'AUTH_INVALID_REQUEST'
        && [400, 401, 403, 404, 410].includes(save.error.status);
    if (!token || refused) {
        return (
            <>
                <AuthHeading icon={Unlink} title={t('linkExpired')}>{t('linkExpiredText')}</AuthHeading>
                <Link href="/forgot-password" className={buttonVariants({ fullWidth: true })}>{t('resendTitle')}</Link>
            </>
        );
    }
    if (save.isSuccess) {
        return (
            <>
                <AuthHeading icon={CircleCheck} title={t('resetDone')}>{t('resetDoneText')}</AuthHeading>
                <Link href="/login" className={buttonVariants({ fullWidth: true })}>{tCommon('signIn')}</Link>
            </>
        );
    }
    return (
        <>
            <AuthHeading title={t('resetTitle')} />
            <form onSubmit={handleSubmit((values) => save.mutate(values))} className="space-y-5" noValidate>
                {save.error && <Alert variant="error"><AlertDescription>{errorMessage(save.error, tCommon('error'))}</AlertDescription></Alert>}
                <Field id="password" label={t('resetTitle')} error={errors.password?.message}>
                    <PasswordInput id="password" autoComplete="new-password" maxLength={100} {...register('password', { validate: (v) => isStrongPassword(v) || t('passwordWeak') })} />
                    <PasswordRules value={watch('password')} />
                </Field>
                <Button type="submit" fullWidth isLoading={save.isPending}>{t('resetAction')}</Button>
            </form>
        </>
    );
}
