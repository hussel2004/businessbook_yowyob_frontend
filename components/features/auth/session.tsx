'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { getCurrentUser } from '@/lib/api/auth';
import { setErrorTexts } from '@/lib/api/client';
import { useAuthStore } from '@/lib/auth/auth-store';
import { getAccessToken } from '@/lib/auth/storage';

/**
 * Relit la session enregistrée, puis la personne sur le serveur : son nom, ses droits ou une suspension ont pu changer
 * depuis la dernière visite. Donne aussi leur langue aux messages d'erreur.
 */
export function Session() {
    const t = useTranslations('errors');

    useEffect(() => setErrorTexts((key) => t(key)), [t]);

    useEffect(() => {
        void useAuthStore.persist.rehydrate();
        const token = getAccessToken();
        if (!token) return;
        getCurrentUser().then((user) => {
            // La personne a pu se déconnecter pendant la réponse
            if (getAccessToken() === token) useAuthStore.getState().setUser(user);
        }, () => {
            // Serveur injoignable : on garde la session connue ; sans elle, il faut se reconnecter
            const { user, expire } = useAuthStore.getState();
            if (!user) expire();
        });
    }, []);

    return null;
}
