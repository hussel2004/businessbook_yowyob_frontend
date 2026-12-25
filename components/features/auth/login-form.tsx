'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { ChevronRight } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { findAccounts, openSession } from '@/lib/api/auth';
import { ApiException, errorMessage } from '@/lib/api/client';
import { useAuthStore } from '@/lib/auth/auth-store';
import { isEmail } from '@/lib/utils/account';
import { isOtherProgram, safeRedirect } from '@/lib/utils/links';
import type { KernelAccount, SignInAccounts } from '@/types/user';
import { AuthHeading } from './auth-heading';
import { PasswordInput } from './password-input';

/** Connexion : adresse et mot de passe, puis le choix du compte quand l'adresse en ouvre plusieurs. */
export function LoginForm() {
    const t = useTranslations('auth');
    const tCommon = useTranslations('common');
    const router = useRouter();
    const queryClient = useQueryClient();
    const redirect = useSearchParams().get('redirect');
    const { isAuthenticated, sessionExpired, setUser } = useAuthStore();
    const [destination] = useState(() => safeRedirect(redirect));
    const [found, setFound] = useState<SignInAccounts | null>(null);
    const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { email: '', password: '' } });

    useEffect(() => {
        if (!isAuthenticated) return;
        if (isOtherProgram(destination)) window.location.replace(destination);
        else router.replace(destination);
    }, [destination, isAuthenticated, router]);

    const enter = async (accounts: SignInAccounts, account: KernelAccount) => {
        const user = await openSession(accounts.selectionToken, account);
        queryClient.removeQueries(); // rien de la personne précédente ne doit rester à l'écran
        setUser(user);
    };
    const signIn = useMutation({
        mutationFn: async ({ email, password }: { email: string; password: string }) => {
            const accounts = await findAccounts(email.trim(), password);
            const [first, second] = accounts.contexts;
            if (!first) throw new ApiException(t('badCredentials'), 'NO_ACCOUNT', 401);
            if (second) setFound(accounts);
            else await enter(accounts, first);
        },
    });
    const choose = useMutation({ mutationFn: (account: KernelAccount) => enter(found!, account) });

    const error = choose.error ?? signIn.error;
    const problem = error && (
        <Alert variant="error">
            <AlertDescription>
                {!(error instanceof ApiException) ? tCommon('error')
                    : error.code === 'EMAIL_NOT_VERIFIED' ? (
                        <>
                            {t('notConfirmed')}{' '}
                            <Link href="/resend-verification" className="font-medium underline">{t('resendTitle')}</Link>
                        </>
                    )
                        : [400, 401, 404].includes(error.status) ? t('badCredentials') : errorMessage(error, tCommon('error'))}
            </AlertDescription>
        </Alert>
    );

    if (found) {
        return (
            <>
                <AuthHeading title={t('chooseTitle')}>{t('chooseText')}</AuthHeading>
                <div className="space-y-4">
                    {problem}
                    <ul className="space-y-2">
                        {found.contexts.map((account) => (
                            <li key={account.contextId}>
                                <button
                                    type="button"
                                    onClick={() => choose.mutate(account)}
                                    disabled={choose.isPending}
                                    className="flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left font-medium transition-colors hover:bg-accent disabled:opacity-50"
                                >
                                    <span className="min-w-0 flex-1">
                                        {account.organizations?.map((o) => o.displayName).filter(Boolean).join(', ') || t('personalAccount')}
                                    </span>
                                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                                </button>
                            </li>
                        ))}
                    </ul>
                    <Button variant="ghost" fullWidth onClick={() => { setFound(null); choose.reset(); }}>{t('otherAddress')}</Button>
                </div>
            </>
        );
    }

    return (
        <>
            <AuthHeading title={t('signInTitle')} />
            <form onSubmit={handleSubmit((values) => signIn.mutate(values))} className="space-y-5" noValidate>
                {problem ?? (sessionExpired && <Alert variant="info"><AlertDescription>{t('sessionExpired')}</AlertDescription></Alert>)}
                <Field id="email" label={t('email')} error={errors.email?.message}>
                    <Input
                        id="email"
                        type="email"
                        autoComplete="username"
                        aria-invalid={!!errors.email}
                        {...register('email', { validate: (v) => isEmail(v) || t('emailInvalid') })}
                    />
                </Field>
                <Field id="password" label={t('password')} error={errors.password?.message}>
                    <PasswordInput
                        id="password"
                        autoComplete="current-password"
                        aria-invalid={!!errors.password}
                        {...register('password', { validate: (v) => !!v || t('passwordRequired') })}
                    />
                </Field>
                <Button type="submit" fullWidth isLoading={signIn.isPending}>{tCommon('signIn')}</Button>
                <div className="space-y-2 text-center text-sm text-muted-foreground">
                    <p><Link href="/forgot-password" className="font-medium text-primary hover:underline">{t('forgotLink')}</Link></p>
                    <p>
                        {t('noAccount')}{' '}
                        <Link href={redirect ? `/register?redirect=${encodeURIComponent(redirect)}` : '/register'} className="font-medium text-primary hover:underline">
                            {tCommon('createAccount')}
                        </Link>
                    </p>
                </div>
            </form>
        </>
    );
}
