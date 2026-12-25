import axios, { AxiosError, type AxiosInstance } from 'axios';
import { getApiBaseUrl } from './endpoints';
import { getAccessToken, SESSION_EXPIRED_EVENT } from '@/lib/auth/storage';

/** Corps d'une erreur du serveur. */
interface ApiError {
    error?: string;
    message?: string;
    fieldErrors?: { field: string; message: string }[];
}

export class ApiException extends Error {
    /** @param status 0 quand le serveur n'a pas répondu */
    constructor(message: string, public readonly code: string, public readonly status: number,
        public readonly details: Record<string, string> = {}) {
        super(message);
        this.name = 'ApiException';
    }
}

/** Textes de l'espace « errors » pour les erreurs qui n'ont pas de phrase à montrer, dans la langue de l'écran. */
type ErrorText = keyof IntlMessages['errors'];
let translate: (key: ErrorText) => string = (key) => key;
export function setErrorTexts(t: (key: ErrorText) => string): void {
    translate = t;
}

const KEY_BY_STATUS: Record<number, ErrorText> = {
    0: 'offline', 400: 'invalid', 401: 'signIn', 403: 'forbidden', 404: 'notFound', 409: 'conflict', 413: 'tooLarge',
    422: 'invalid', 429: 'tooMany', 502: 'unavailable', 503: 'unavailable', 504: 'unavailable',
};

/** Erreurs dont le message, technique ou en une seule langue, est remplacé par le nôtre. */
const OWN_TEXT = ['INTERNAL_SERVER_ERROR', 'ACCESS_DENIED', 'DATA_INTEGRITY_VIOLATION', 'KERNEL_UNAVAILABLE', 'FILE_TOO_LARGE'];

/** Certains refus du kernel arrivent en JSON dans le message. */
function kernelRefusal(message: string | undefined): { message?: string; errorCode?: string } | undefined {
    if (!message?.startsWith('{')) return undefined;
    try {
        return JSON.parse(message);
    } catch {
        return undefined;
    }
}

function toApiException(error: AxiosError<ApiError>): ApiException {
    const status = error.response?.status ?? 0;
    const data = error.response?.data;
    const kernel = kernelRefusal(data?.message);
    const code = kernel?.errorCode ?? data?.error ?? 'ERROR';
    const fields = data?.fieldErrors ?? [];
    // Une saisie refusée : le message du premier champ en dit plus que « Invalid request »
    const told = fields[0]?.message ?? (kernel ? kernel.message : data?.message);
    const message = told && !OWN_TEXT.includes(code) ? told : translate(KEY_BY_STATUS[status] ?? 'server');
    return new ApiException(message, code, status, Object.fromEntries(fields.map((e) => [e.field, e.message])));
}

/** Se connecter, s'inscrire ou changer de mot de passe se fait sans session : un refus n'en termine aucune. */
const WITHOUT_SESSION = /^\/auth\/(?!me$)/;

function createApiClient(): AxiosInstance {
    const client = axios.create({ timeout: 60_000, headers: { Accept: 'application/json' } });

    client.interceptors.request.use((config) => {
        // Résolu à chaque requête, pour ne jamais figer une adresse calculée côté serveur dans le code du navigateur
        config.baseURL ??= getApiBaseUrl();
        const token = getAccessToken();
        if (token && !WITHOUT_SESSION.test(config.url ?? '')) config.headers.Authorization = `Bearer ${token}`;
        config.headers['X-Request-ID'] = `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
        return config;
    });

    client.interceptors.response.use(undefined, (error: AxiosError<ApiError>) => {
        // Le kernel ne renouvelle pas les jetons : un 401 termine la session, et le magasin de session écoute
        if (error.response?.status === 401 && !WITHOUT_SESSION.test(error.config?.url ?? '') && typeof window !== 'undefined') {
            window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        }
        return Promise.reject(toApiException(error));
    });

    return client;
}

/** Message à montrer pour une erreur quelconque. */
export function errorMessage(error: unknown, fallback: string): string {
    return error instanceof ApiException ? error.message : fallback;
}

export const apiClient = createApiClient();

export async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
    return (await apiClient.get<T>(url, { params })).data;
}

export async function post<T>(url: string, data?: unknown): Promise<T> {
    return (await apiClient.post<T>(url, data)).data;
}

export async function put<T>(url: string, data?: unknown): Promise<T> {
    return (await apiClient.put<T>(url, data)).data;
}

export async function patch<T>(url: string, data?: unknown): Promise<T> {
    return (await apiClient.patch<T>(url, data)).data;
}

export async function del<T = void>(url: string): Promise<T> {
    return (await apiClient.delete<T>(url)).data;
}

/** Envoie un fichier, avec d'éventuels champs de formulaire. */
export async function upload<T>(url: string, file: File, fields: Record<string, unknown> = {}): Promise<T> {
    const form = new FormData();
    form.append('file', file);
    Object.entries(fields).forEach(([key, value]) => form.append(key, String(value)));
    return post<T>(url, form);
}
