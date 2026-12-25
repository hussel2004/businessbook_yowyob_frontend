'use client';

import { useMemo } from 'react';
import { useLocale } from 'next-intl';

/**
 * Heure affichée sur la pendule de l'entreprise. Le serveur envoie « 2026-12-26T10:00+01:00 » : on garde 10:00,
 * même si le client regarde le site depuis un autre pays.
 */
function wallClock(iso: string): Date {
    return new Date(`${iso.slice(0, 16)}:00Z`);
}

/** Formats d'affichage dans la langue choisie. */
export function useFormat() {
    const locale = useLocale();
    return useMemo(() => {
        const language = locale === 'en' ? 'en-GB' : 'fr-FR';
        const wall = (iso: string, options: Intl.DateTimeFormatOptions) =>
            new Intl.DateTimeFormat(language, { ...options, timeZone: 'UTC' }).format(wallClock(iso));
        const number = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
        const relative = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });

        return {
            number: (value: number) => number.format(value),
            /** Note moyenne : « 4,7 » */
            rating: (value: number) => number.format(Math.round(value * 10) / 10),
            money: (amount: number, currency = 'XAF') => `${number.format(amount)} ${currency === 'XAF' ? 'FCFA' : currency}`,
            /** « lundi 28 décembre » */
            day: (iso: string) => wall(iso.length === 10 ? `${iso}T00:00` : iso, { weekday: 'long', day: 'numeric', month: 'long' }),
            /** « 09:30 » */
            time: (iso: string) => wall(iso, { hour: '2-digit', minute: '2-digit' }),
            /** « lun. 28 déc. à 09:30 » */
            slot: (iso: string) => wall(iso, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
            /** « 12 mars 2027 », pour un instant ou un jour seul */
            date: (iso: string) => new Intl.DateTimeFormat(language, { dateStyle: 'long' }).format(new Date(iso.length === 10 ? `${iso}T12:00` : iso)),
            /** Date et heure d'un événement, à l'heure du visiteur */
            moment: (iso: string) => new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso)),
            /** « il y a 5 minutes » */
            ago: (iso: string) => {
                const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
                const steps: [Intl.RelativeTimeFormatUnit, number][] = [['day', 86400], ['hour', 3600], ['minute', 60]];
                const [unit, size] = steps.find(([, s]) => Math.abs(seconds) >= s) ?? ['second', 1];
                return relative.format(Math.trunc(seconds / size), unit);
            },
            /** « 1 h 30 » */
            duration: (minutes: number) => {
                const h = Math.floor(minutes / 60), m = minutes % 60;
                return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
            },
        };
    }, [locale]);
}
