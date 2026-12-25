import type fr from '@/messages/fr.json';

declare global {
    /** Un texte demandé par le code et absent des traductions devient une erreur de compilation. */
    // eslint-disable-next-line @typescript-eslint/no-empty-interface
    interface IntlMessages extends FrenchMessages { }
}
type FrenchMessages = typeof fr;
