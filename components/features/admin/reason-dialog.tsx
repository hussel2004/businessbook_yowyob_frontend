'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Textarea } from '@/components/ui/textarea';

interface ReasonDialogProps {
    title: string;
    /** Ce qui va se passer, et qui lira le motif */
    text: string;
    confirmLabel: string;
    destructive?: boolean;
    optional?: boolean;
    isLoading: boolean;
    onConfirm: (reason: string) => void;
    onClose: () => void;
}

/** Une décision qui se justifie : la personne concernée lira le motif. */
export function ReasonDialog({ title, text, confirmLabel, destructive = true, optional, isLoading, onConfirm, onClose }: ReasonDialogProps) {
    const t = useTranslations('admin');
    const tCommon = useTranslations('common');
    const [reason, setReason] = useState('');
    const [missing, setMissing] = useState(false);

    const confirm = (e: React.FormEvent) => {
        e.preventDefault();
        if (!optional && !reason.trim()) setMissing(true);
        else onConfirm(reason.trim());
    };
    return (
        <Modal open onOpenChange={onClose}>
            <form onSubmit={confirm} noValidate>
                <ModalHeader><ModalTitle>{title}</ModalTitle></ModalHeader>
                <ModalBody className="space-y-4">
                    <p className="text-sm text-muted-foreground">{text}</p>
                    <Field id="reason" label={t('reason')} optional={optional} error={missing && !reason.trim() ? t('reasonMissing') : undefined}>
                        <Textarea id="reason" rows={3} maxLength={500} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} error={missing && !reason.trim()} />
                    </Field>
                </ModalBody>
                <ModalFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>{tCommon('cancel')}</Button>
                    <Button type="submit" variant={destructive ? 'destructive' : 'default'} isLoading={isLoading}>{confirmLabel}</Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
