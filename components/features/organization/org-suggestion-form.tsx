'use client';

import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ModalBody, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/api/client';
import { createSuggestion } from '@/lib/api/suggestions';
import { useAuthStore } from '@/lib/auth/auth-store';

const CATEGORIES = ['amelioration', 'produit', 'service', 'autre'] as const;

interface FormValues {
    senderName: string;
    senderEmail: string;
    category: (typeof CATEGORIES)[number];
    content: string;
}

/** Boîte à idées, ouverte à tous ; à placer dans une fenêtre. */
export function OrgSuggestionForm({ organizationId, onClose }: { organizationId: string; onClose: () => void }) {
    const t = useTranslations('suggestions');
    const tCommon = useTranslations('common');
    const user = useAuthStore((s) => s.user);
    const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
        defaultValues: {
            senderName: user?.displayName || [user?.firstName, user?.lastName].filter(Boolean).join(' '),
            senderEmail: user?.email ?? '',
            category: 'amelioration',
            content: '',
        },
    });
    const send = useMutation({
        mutationFn: (data: FormValues) => createSuggestion(organizationId, { ...data, senderEmail: data.senderEmail || undefined }),
    });

    if (send.isSuccess) {
        return (
            <>
                <ModalHeader>
                    <ModalTitle>{t('sent')}</ModalTitle>
                    <ModalDescription>{t('sentText')}</ModalDescription>
                </ModalHeader>
                <ModalFooter><Button onClick={onClose}>{tCommon('close')}</Button></ModalFooter>
            </>
        );
    }

    return (
        <form onSubmit={handleSubmit((data) => send.mutate(data))} noValidate>
            <ModalHeader>
                <ModalTitle>{t('formTitle')}</ModalTitle>
                <ModalDescription>{t('formText')}</ModalDescription>
            </ModalHeader>
            <ModalBody className="space-y-4">
                {send.error && <Alert variant="error"><AlertDescription>{errorMessage(send.error, tCommon('error'))}</AlertDescription></Alert>}
                <div className="space-y-2">
                    <Label htmlFor="suggestion-category">{t('about')}</Label>
                    <Select id="suggestion-category" defaultValue="amelioration" {...register('category')}>
                        {CATEGORIES.map((c) => <option key={c} value={c}>{t(`category.${c}`)}</option>)}
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="suggestion-content">{t('content')}</Label>
                    <Textarea id="suggestion-content" rows={5} maxLength={2000} error={!!errors.content}
                        {...register('content', { validate: (v) => v.trim().length >= 10 || t('contentTooShort') })} />
                    {errors.content && <p className="text-sm text-destructive" role="alert">{errors.content.message}</p>}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="suggestion-name">{t('name')}</Label>
                        <Input id="suggestion-name" autoComplete="name" error={!!errors.senderName}
                            {...register('senderName', { validate: (v) => !!v.trim() || t('nameMissing') })} />
                        {errors.senderName && <p className="text-sm text-destructive" role="alert">{errors.senderName.message}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="suggestion-email">{t('email')} <span className="font-normal text-muted-foreground">({tCommon('optional')})</span></Label>
                        <Input id="suggestion-email" type="email" autoComplete="email" {...register('senderEmail')} />
                    </div>
                </div>
            </ModalBody>
            <ModalFooter className="gap-2">
                <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                <Button type="submit" isLoading={send.isPending}>{t('send')}</Button>
            </ModalFooter>
        </form>
    );
}
