'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Modal, ModalBody, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { AdCard, useAd } from './ad-slot';

const SEEN = 'bb-ad-seen';
const DELAY = 4000;

/** Publicité en fenêtre, une seule fois par visite, qu'on ferme quand on veut. */
export function AdPopup() {
    const t = useTranslations('ads');
    const [due, setDue] = useState(false);
    const [closed, setClosed] = useState(false);
    const ad = useAd('POPUP', due);

    useEffect(() => {
        let seen = true;
        // Sans stockage, mieux vaut ne rien montrer que revenir à chaque page
        try { seen = !!sessionStorage.getItem(SEEN); } catch { /* navigation privée */ }
        if (seen) return;
        const timer = setTimeout(() => setDue(true), DELAY);
        return () => clearTimeout(timer);
    }, []);
    useEffect(() => {
        if (ad) sessionStorage.setItem(SEEN, '1');
    }, [ad]);

    if (!ad || closed) return null;
    return (
        <Modal open onOpenChange={() => setClosed(true)}>
            <ModalHeader className="border-0 pb-0"><ModalTitle className="text-sm font-normal text-muted-foreground">{t('popupTitle')}</ModalTitle></ModalHeader>
            <ModalBody><AdCard ad={ad} onOpen={() => setClosed(true)} className="sm:flex-col [&>span:first-child]:sm:w-full" /></ModalBody>
        </Modal>
    );
}
