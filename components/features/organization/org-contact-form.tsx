'use client';

import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ModalBody, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/api/client';
import { submitInquiry, type InquiryRequest } from '@/lib/api/public';
import { useAuthStore } from '@/lib/auth/auth-store';
import { isEmail } from '@/lib/utils/account';

interface OrgContactFormProps {
    organizationId: string;
    organizationName: string;
    onClose: () => void;
}


/** Écrire à l'entreprise ; à placer dans une fenêtre. */
export function OrgContactForm({ organizationId, organizationName, onClose }: OrgContactFormProps) {
    const t = useTranslations('messages');
    const tCommon = useTranslations('common');
    const user = useAuthStore((s) => s.user);
    const queryClient = useQueryClient();
    const { register, handleSubmit, formState: { errors } } = useForm<InquiryRequest>({
        defaultValues: {
            name: user?.displayName || [user?.firstName, user?.lastName].filter(Boolean).join(' '),
            email: user?.email ?? '',
            phone: '',
            subject: '',
            message: '',
        },
    });
    const send = useMutation({
        mutationFn: (data: InquiryRequest) => submitInquiry(organizationId, { ...data, phone: data.phone || undefined }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sent-messages'] }),
    });

    if (send.isSuccess) {
        return (
            <>
                <ModalHeader>
                    <ModalTitle>{t('sent')}</ModalTitle>
                    <ModalDescription>{t('sentText', { name: organizationName })}</ModalDescription>
                </ModalHeader>
                <ModalFooter className="gap-2">
                    <Button variant="outline" onClick={onClose}>{tCommon('close')}</Button>
                    <Link href="/inquiries" className={buttonVariants()}>{t('seeMine')}</Link>
                </ModalFooter>
            </>
        );
    }

    const field = (name: keyof InquiryRequest) => ({ id: `message-${name}`, error: !!errors[name] });
    const problem = (name: keyof InquiryRequest) =>
        errors[name] && <p className="text-sm text-destructive" role="alert">{errors[name]?.message}</p>;

    return (
        <form onSubmit={handleSubmit((data) => send.mutate(data))} noValidate>
            <ModalHeader>
                <ModalTitle>{t('writeTo', { name: organizationName })}</ModalTitle>
            </ModalHeader>
            <ModalBody className="space-y-4">
                {send.error && <Alert variant="error"><AlertDescription>{errorMessage(send.error, tCommon('error'))}</AlertDescription></Alert>}
                <div className="space-y-2">
                    <Label htmlFor="message-subject">{t('subject')}</Label>
                    <Input {...field('subject')} maxLength={200} {...register('subject', { validate: (v) => !!v?.trim() || t('subjectMissing') })} />
                    {problem('subject')}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="message-message">{t('message')}</Label>
                    <Textarea {...field('message')} rows={5} maxLength={5000} {...register('message', { validate: (v) => !!v.trim() || t('messageMissing') })} />
                    {problem('message')}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="message-name">{t('name')}</Label>
                        <Input {...field('name')} autoComplete="name" {...register('name', { validate: (v) => !!v.trim() || t('nameMissing') })} />
                        {problem('name')}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="message-phone">{t('phone')} <span className="font-normal text-muted-foreground">({tCommon('optional')})</span></Label>
                        <Input {...field('phone')} type="tel" autoComplete="tel" {...register('phone')} />
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="message-email">{t('email')}</Label>
                    <Input {...field('email')} type="email" autoComplete="email" {...register('email', { validate: (v) => isEmail(v) || t('emailInvalid') })} />
                    {problem('email')}
                </div>
            </ModalBody>
            <ModalFooter className="gap-2">
                <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                <Button type="submit" isLoading={send.isPending}>{t('send')}</Button>
            </ModalFooter>
        </form>
    );
}
