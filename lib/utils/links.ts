/**
 * Adresse saisie par un utilisateur, rendue sûre pour un attribut href : seuls le web, l'e-mail et le téléphone
 * sont admis. Un « javascript: » donne undefined, donc un lien inerte.
 */
export function safeExternalUrl(value: string | null | undefined): string | undefined {
    const text = value?.trim();
    if (!text) return undefined;
    const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
    try {
        const url = new URL(withScheme);
        return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : undefined;
    } catch {
        return undefined;
    }
}

/** Itinéraire dans l'application de cartes du visiteur ; undefined si le lieu n'est pas situé. */
export function directionsUrl(place: { latitude?: number | null; longitude?: number | null } | null | undefined): string | undefined {
    return place?.latitude != null && place.longitude != null
        ? `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`
        : undefined;
}

/** Adresse de l'espace développeur, qui est un autre programme servi sous le même site. */
export const DEVELOPER_SPACE = '/developpeur';

/** Le routeur de Next ne connaît pas ces pages : il faut un lien ordinaire. */
export function isOtherProgram(path: string): boolean {
    return /^\/developpeur(\/|\?|$)/.test(path);
}

/** Page interne où revenir après la connexion ; jamais un autre site. */
export function safeRedirect(path: string | null | undefined, fallback = '/dashboard'): string {
    return path && /^\/(?![/\\])/.test(path) ? path : fallback;
}
