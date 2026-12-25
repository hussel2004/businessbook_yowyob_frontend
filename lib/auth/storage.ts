import Cookies from 'js-cookie';

const ACCESS_TOKEN = 'bb_access_token';

/** Émis quand le serveur refuse le jeton : la session est finie, quelle que soit la page. */
export const SESSION_EXPIRED_EVENT = 'bb:session-expired';

export function getAccessToken(): string | null {
    return typeof window === 'undefined' ? null : Cookies.get(ACCESS_TOKEN) ?? null;
}

/**
 * Le cookie vit aussi longtemps que le jeton. La durée vient du serveur, pas de la date inscrite dans le jeton :
 * l'horloge d'un téléphone peut être fausse.
 */
export function setAccessToken(token: string, expiresInSeconds: number): void {
    Cookies.set(ACCESS_TOKEN, token, {
        expires: new Date(Date.now() + expiresInSeconds * 1000),
        sameSite: 'lax',
        secure: window.location.protocol === 'https:',
    });
}

export function clearAccessToken(): void {
    Cookies.remove(ACCESS_TOKEN);
}
