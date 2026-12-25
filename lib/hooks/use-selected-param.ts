'use client';

import { useCallback } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/** Élément ouvert d'une liste, gardé dans l'adresse : un lien y mène et le bouton « retour » le ferme. */
export function useSelectedParam(name: string): [string | null, (id: string | null) => void] {
    const pathname = usePathname();
    const selected = useSearchParams()?.get(name) ?? null;
    const select = useCallback((id: string | null) => {
        window.history.pushState(null, '', id ? `${pathname}?${name}=${id}` : pathname);
    }, [name, pathname]);
    return [selected, select];
}
