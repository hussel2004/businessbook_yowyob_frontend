'use client';

import { useTranslations } from 'next-intl';
import { Button } from './button';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from './modal';

interface ConfirmDialogProps {
    title: string;
    text?: React.ReactNode;
    /** Nom de l'action, le même que sur le bouton qui a ouvert la fenêtre */
    confirmLabel: string;
    destructive?: boolean;
    isLoading?: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

/** Demande une confirmation avant une action qu'on ne peut pas annuler. */
export function ConfirmDialog({ title, text, confirmLabel, destructive = true, isLoading, onConfirm, onClose }: ConfirmDialogProps) {
    const t = useTranslations('common');
    return (
        <Modal open onOpenChange={onClose} size="sm">
            <ModalHeader><ModalTitle>{title}</ModalTitle></ModalHeader>
            {text && <ModalBody className="text-sm text-muted-foreground">{text}</ModalBody>}
            <ModalFooter className="gap-2">
                <Button variant="outline" onClick={onClose} disabled={isLoading}>{t('cancel')}</Button>
                <Button variant={destructive ? 'destructive' : 'default'} onClick={onConfirm} isLoading={isLoading}>{confirmLabel}</Button>
            </ModalFooter>
        </Modal>
    );
}
