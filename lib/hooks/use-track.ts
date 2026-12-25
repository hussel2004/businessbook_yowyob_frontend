'use client';

import { useCallback, useEffect } from 'react';
import { trackClick, trackView, type ClickType } from '@/lib/api/analytics';
import { newId } from '@/lib/utils/id';

const KEY = 'bb-visit';

/** Un visiteur garde le même numéro tant que son onglet est ouvert ; il ne sert qu'à ne pas le compter deux fois. */
function visitId(): string | undefined {
    try {
        const known = sessionStorage.getItem(KEY);
        if (known) return known;
        const id = newId();
        sessionStorage.setItem(KEY, id);
        return id;
    } catch {
        return undefined;
    }
}

/** Compte une visite à l'ouverture de la page. Une mesure perdue ne gêne jamais le visiteur. */
export function useView(targetType: 'organization' | 'post', id: string | undefined) {
    useEffect(() => {
        if (id) trackView(targetType, id, visitId()).catch(() => undefined);
    }, [targetType, id]);
}

/** Compte la visite d'une fiche et donne de quoi compter les clics. */
export function useTrack(organizationId: string | undefined) {
    useView('organization', organizationId);

    return useCallback((type: ClickType) => {
        if (organizationId) trackClick(type, organizationId, visitId()).catch(() => undefined);
    }, [organizationId]);
}
