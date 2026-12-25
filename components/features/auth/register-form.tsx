'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { MailCheck } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { signUp, type SignUpInput } from '@/lib/api/auth';
import { ApiException, errorMessage } from '@/lib/api/client';
import { isEmail, isStrongPassword, isUsername } from '@/lib/utils/account';
import { AuthHeading } from './auth-heading';
import { PasswordInput, PasswordRules } from './password-input';

const PURPOSES = ['VISITOR', 'BUSINESS'] as const;

export function RegisterForm() {
    const t = useTranslations('auth');
    const tCommon = useTranslations('common');
    const redirect = useSearchParams().get('redirect');
    const signInHref = redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login';
    const { register, handleSubmit, watch, formState: { errors } } = useForm<SignUpInput & { terms: boolean }>({
        defaultValues: {
            email: '', username: '', password: '', firstName: '', lastName: '', terms: false,
            accountType: redirect === '/organizations/create' ? 'BUSINESS' : 'VISITOR',
        },
    });
    const create = useMutation({
        mutationFn: ({ terms: _, ...input }: SignUpInput & { terms: boolean }) => signUp({
            ...input,
            email: input.email.trim(), username: input.username.trim(), firstName: input.firstName.trim(), lastName: input.lastName.trim(),
        }),
    });
    const strong = (chunks: React.ReactNode) => <strong className="font-medium text-foreground">{chunks}</strong>;
    const link = (href: string) => function TextLink(chunks: React.ReactNode) {
        return <Link href={href} target="_blank" className="font-medium text-primary hover:underline">{chunks}</Link>;
    };

    if (create.isSuccess) {
        return (
            <>
                <AuthHeading icon={MailCheck} title={t('confirmTitle')}>
                    <p>{t.rich('confirmText', { email: create.variables.email.trim(), b: strong })}</p>
                </AuthHeading>
                <Link href={signInHref} className={buttonVariants({ fullWidth: true })}>{tCommon('signIn')}</Link>
                <p className="mt-4 text-center text-sm text-muted-foreground">
                    {t('nothingReceived')}{' '}
                    <Link href="/resend-verification" className="font-medium text-primary hover:underline">{t('resendTitle')}</Link>
                </p>
            </>
        );
    }

    const purpose = watch('accountType');
    return (
        <>
            <AuthHeading title={tCommon('createAccount')} />
            <form onSubmit={handleSubmit((values) => create.mutate(values))} className="space-y-5" noValidate>
                {create.error && (
                    <Alert variant="error">
                        <AlertDescription>
                            {create.error instanceof ApiException && create.error.status === 409 ? t('alreadyUsed') : errorMessage(create.error, tCommon('error'))}
                        </AlertDescription>
                    </Alert>
                )}
                <fieldset>
                    <legend className="mb-2 text-sm font-medium">{t('purpose')}</legend>
                    <div className="space-y-2">
                        {PURPOSES.map((value) => (
                            <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-accent ${purpose === value ? 'border-primary bg-primary/5' : ''}`}>
                                <input type="radio" value={value} className="mt-1 h-4 w-4 accent-primary" {...register('accountType')} />
                                <span>
                                    <span className="block text-sm font-medium">{t(`purposes.${value}.name`)}</span>
                                    <span className="block text-sm text-muted-foreground">{t(`purposes.${value}.text`)}</span>
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field id="firstName" label={t('firstName')} error={errors.firstName?.message}>
                        <Input id="firstName" autoComplete="given-name" maxLength={50} {...register('firstName', { validate: (v) => v.trim().length > 1 || t('firstNameRequired') })} />
                    </Field>
                    <Field id="lastName" label={t('lastName')} error={errors.lastName?.message}>
                        <Input id="lastName" autoComplete="family-name" maxLength={50} {...register('lastName', { validate: (v) => v.trim().length > 1 || t('lastNameRequired') })} />
                    </Field>
                </div>
                <Field id="email" label={t('email')} error={errors.email?.message}>
                    <Input id="email" type="email" autoComplete="email" {...register('email', { validate: (v) => isEmail(v) || t('emailInvalid') })} />
                </Field>
                <Field id="username" label={t('username')} hint={t('usernameHint')} error={errors.username?.message}>
                    <Input
                        id="username"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        maxLength={32}
                        {...register('username', { validate: (v) => isUsername(v) || t('usernameInvalid') })}
                    />
                </Field>
                <Field id="password" label={t('password')} error={errors.password?.message}>
                    <PasswordInput id="password" autoComplete="new-password" maxLength={100} {...register('password', { validate: (v) => isStrongPassword(v) || t('passwordWeak') })} />
                    <PasswordRules value={watch('password')} />
                </Field>
                <div>
                    <label className="flex items-start gap-3 text-sm">
                        <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-primary" {...register('terms', { validate: (v) => v || t('termsRequired') })} />
                        <span>{t.rich('terms', { terms: link('/terms'), privacy: link('/privacy') })}</span>
                    </label>
                    {errors.terms && <p className="mt-2 text-sm text-destructive" role="alert">{errors.terms.message}</p>}
                </div>
                <Button type="submit" fullWidth isLoading={create.isPending}>{tCommon('createAccount')}</Button>
                <p className="text-center text-sm text-muted-foreground">
                    {t('haveAccount')}{' '}
                    <Link href={signInHref} className="font-medium text-primary hover:underline">{tCommon('signIn')}</Link>
                </p>
            </form>
        </>
    );
}
