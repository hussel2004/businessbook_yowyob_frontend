'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from './button';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from './modal';

interface AuthPromptModalProps {
    isOpen: boolean;
    onClose: () => void;
    /** Verbe à l'infinitif, déjà traduit : « réserver » */
    action?: string;
    /** Où revenir ensuite ; la page en cours par défaut */
    redirectPath?: string;
}

/** Demande de se connecter avant une action, puis ramène la personne où elle en était. */
export function AuthPromptModal({ isOpen, onClose, action, redirectPath }: AuthPromptModalProps) {
    const t = useTranslations('auth');
    const tCommon = useTranslations('common');
    const router = useRouter();

    const go = (page: 'login' | 'register') => {
        const back = redirectPath ?? window.location.pathname + window.location.search;
        onClose();
        router.push(`/${page}?redirect=${encodeURIComponent(back)}`);
    };

    return (
        <Modal open={isOpen} onOpenChange={onClose} size="sm">
            <ModalHeader><ModalTitle>{t('promptTitle')}</ModalTitle></ModalHeader>
            <ModalBody className="text-sm text-muted-foreground">
                {action ? t('promptText', { action }) : t('promptTextDefault')}
            </ModalBody>
            <ModalFooter className="gap-2">
                <Button variant="outline" onClick={() => go('register')}>{tCommon('createAccount')}</Button>
                <Button onClick={() => go('login')}>{tCommon('signIn')}</Button>
            </ModalFooter>
        </Modal>
    );
}
