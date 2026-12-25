'use client';

import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { submitVerificationDocument, uploadVerificationFile } from '@/lib/api/organization';
import { useAction } from '@/lib/hooks/use-action';
import { MAX_FILE_SIZE } from '@/lib/utils/files';
import { useDocumentType } from './document-status';

const PROPOSED = ['business_license', 'tax_certificate', 'id_card', 'ownership_proof', 'other'] as const;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

interface FormValues {
    documentType: string;
    files: FileList | null;
    documentNumber: string;
    issuingAuthority: string;
    issueDate: string;
    expiryDate: string;
}

/** Envoi d'une pièce à l'administration, qui la contrôle. */
export function DocumentForm({ organizationId, onClose }: { organizationId: string; onClose: () => void }) {
    const t = useTranslations('verification');
    const tCommon = useTranslations('common');
    const documentType = useDocumentType();
    const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
        defaultValues: { documentType: PROPOSED[0], files: null, documentNumber: '', issuingAuthority: '', issueDate: '', expiryDate: '' },
    });
    const send = useAction(async ({ files, ...v }: FormValues) => {
        const file = files![0]!;
        const { url } = await uploadVerificationFile(file);
        return submitVerificationDocument(organizationId, {
            documentType: v.documentType,
            fileUrl: url,
            fileName: file.name,
            documentNumber: v.documentNumber.trim() || undefined,
            issuingAuthority: v.issuingAuthority.trim() || undefined,
            issueDate: v.issueDate || undefined,
            expiryDate: v.expiryDate || undefined,
        });
    }, { refresh: [['organization-verification', organizationId]], done: t('sent'), onDone: onClose });

    const checkFile = (files: FileList | null) => {
        const file = files?.[0];
        if (!file) return t('form.fileMissing');
        if (!ACCEPTED.includes(file.type)) return t('form.fileWrong');
        return file.size <= MAX_FILE_SIZE || t('form.fileTooLarge');
    };

    return (
        <Modal open onOpenChange={onClose}>
            <form onSubmit={handleSubmit((values) => send.mutate(values))} noValidate>
                <ModalHeader><ModalTitle>{t('send')}</ModalTitle></ModalHeader>
                <ModalBody className="space-y-5">
                    <Field id="document-type" label={t('form.type')}>
                        <Select id="document-type" defaultValue={PROPOSED[0]} {...register('documentType')}>
                            {PROPOSED.map((type) => <option key={type} value={type}>{documentType(type)}</option>)}
                        </Select>
                    </Field>
                    <Field id="document-file" label={t('form.file')} hint={t('form.fileHint')} error={errors.files?.message}>
                        <Input id="document-file" type="file" accept={ACCEPTED.join(',')} error={!!errors.files} {...register('files', { validate: checkFile })} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="document-number" label={t('form.number')} optional><Input id="document-number" maxLength={100} {...register('documentNumber')} /></Field>
                        <Field id="document-authority" label={t('form.authority')} optional><Input id="document-authority" maxLength={255} {...register('issuingAuthority')} /></Field>
                        <Field id="document-issued" label={t('form.issued')} optional><Input id="document-issued" type="date" {...register('issueDate')} /></Field>
                        <Field id="document-expiry" label={t('form.expiry')} optional error={errors.expiryDate?.message}>
                            <Input id="document-expiry" type="date" error={!!errors.expiryDate}
                                {...register('expiryDate', { validate: (v, all) => !v || !all.issueDate || v > all.issueDate || t('form.expiryInvalid') })} />
                        </Field>
                    </div>
                </ModalBody>
                <ModalFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                    <Button type="submit" isLoading={send.isPending}>{t('send')}</Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
