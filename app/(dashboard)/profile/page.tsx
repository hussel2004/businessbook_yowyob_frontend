'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { PageTitle } from '@/components/layout/page-title';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input } from '@/components/ui/input';
import { getCurrentUser } from '@/lib/api/auth';
import { updateProfile, type ProfileInput } from '@/lib/api/profile';
import { useAuthStore } from '@/lib/auth/auth-store';
import { useAction } from '@/lib/hooks/use-action';

export default function ProfilePage() {
    const t = useTranslations('profile');
    const { user, setUser } = useAuthStore();
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<ProfileInput>({
        defaultValues: {
            displayName: user?.displayName ?? '', firstName: user?.firstName ?? '', lastName: user?.lastName ?? '', avatarUrl: user?.avatarUrl ?? '',
        },
    });
    const save = useAction(async (input: ProfileInput) => {
        await updateProfile(input);
        return getCurrentUser();
    }, { done: t('updated'), onDone: setUser });
    const required = (message: string) => ({ validate: (value: string) => !!value.trim() || message });

    return (
        <div className="max-w-2xl space-y-6">
            <PageTitle title={t('title')} description={t('subtitle')} />
            <form onSubmit={handleSubmit((values) => save.mutate(values))} className="space-y-6" noValidate>
                <div className="flex flex-wrap items-start gap-6">
                    <Field id="avatar" label={t('photo')} optional className="w-40">
                        <ImageUpload category="avatars" aspect="square" value={watch('avatarUrl')} onChange={(url) => setValue('avatarUrl', url ?? '')} />
                    </Field>
                    <Field id="displayName" label={t('displayName')} hint={t('displayNameHint')} error={errors.displayName?.message} className="min-w-0 flex-1 basis-60">
                        <Input id="displayName" maxLength={100} {...register('displayName', required(t('displayNameRequired')))} />
                    </Field>
                </div>
                <div className="grid gap-6 sm:grid-cols-2">
                    <Field id="firstName" label={t('firstName')} error={errors.firstName?.message}>
                        <Input id="firstName" autoComplete="given-name" maxLength={50} {...register('firstName', required(t('firstNameRequired')))} />
                    </Field>
                    <Field id="lastName" label={t('lastName')} error={errors.lastName?.message}>
                        <Input id="lastName" autoComplete="family-name" maxLength={50} {...register('lastName', required(t('lastNameRequired')))} />
                    </Field>
                </div>
                <Button type="submit" isLoading={save.isPending}>{t('save')}</Button>
            </form>
            <section className="space-y-4 border-t pt-6">
                <h2 className="text-lg font-semibold">{t('signInTitle')}</h2>
                <dl className="space-y-3 text-sm">
                    <div>
                        <dt className="text-muted-foreground">{t('email')}</dt>
                        <dd className="font-medium">{user?.email}</dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">{t('password')}</dt>
                        <dd><Link href="/forgot-password" className="font-medium text-primary hover:underline">{t('changePassword')}</Link></dd>
                    </div>
                </dl>
            </section>
        </div>
    );
}
