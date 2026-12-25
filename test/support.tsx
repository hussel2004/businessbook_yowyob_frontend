import type { ReactNode } from 'react';
import { act, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { NextIntlClientProvider } from 'next-intl';
import { Toaster } from 'react-hot-toast';

import { Session } from '@/components/features/auth/session';
import { apiClient } from '@/lib/api/client';
import { useAuthStore } from '@/lib/auth/auth-store';
import { setAccessToken } from '@/lib/auth/storage';
import fr from '@/messages/fr.json';
import type { User } from '@/types/user';

interface Received {
    method: string;
    url: string;
    params: Record<string, unknown>;
    body: any;
}
class Refusal {
    constructor(public status: number, public body: unknown) { }
}
/** Réponse en erreur du faux serveur. */
export const refuse = (status: number, body: unknown = {}) => new Refusal(status, body);

/** Requêtes que le faux serveur ne connaissait pas : elles font échouer le test. */
export const unexpected: string[] = [];

/**
 * Faux serveur : « GET /orders/mine » → réponse, ou fonction qui la calcule. Rend la liste des requêtes reçues, pour
 * vérifier ce que l'écran a réellement envoyé.
 */
export function serve(answers: Record<string, unknown>): Received[] {
    const routes: Record<string, unknown> = { 'GET /auth/me': () => useAuthStore.getState().user, ...answers };
    const received: Received[] = [];
    apiClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        const name = `${config.method?.toUpperCase()} ${config.url}`;
        const params = Object.fromEntries(Object.entries(config.params ?? {}).filter(([, value]) => value !== undefined));
        const request = { method: name.split(' ')[0]!, url: config.url!, params, body: typeof config.data === 'string' ? JSON.parse(config.data) : config.data };
        received.push(request);
        if (!(name in routes)) unexpected.push(name);
        const route = name in routes ? routes[name] : refuse(501);
        const answer = await (typeof route === 'function' ? route(request) : route);
        const [status, data] = answer instanceof Refusal ? [answer.status, answer.body] : [200, answer];
        const response = { data, status, statusText: '', headers: {}, config };
        if (status >= 400) throw new AxiosError('refus', undefined, config, {}, response);
        return response;
    };
    return received;
}
/** Ce qui a été envoyé à une adresse, dans l'ordre. */
export const sent = (received: Received[], method: string, url: string) => received.filter((r) => r.method === method && r.url === url);

export const person = (plus: Partial<User> = {}): User => ({
    id: 'u1', actorId: 'a1', email: 'awa@exemple.cm', accountType: 'VISITOR', displayName: 'Awa Ndiaye', firstName: 'Awa', lastName: 'Ndiaye',
    avatarUrl: null, isPlatformAdmin: false, isPlatformSuperAdmin: false, isSuspended: false, suspensionReason: null, ...plus,
});

export function signIn(user: User = person()) {
    setAccessToken('jeton', 3600);
    act(() => useAuthStore.getState().setUser(user));
    return user;
}

/** Affiche un écran comme dans l'application : textes français, données, session et confirmations. */
export function show(screen: ReactNode, address = '/') {
    window.history.replaceState(null, '', address);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 300_000 } } });
    return render(
        <NextIntlClientProvider locale="fr" messages={fr} timeZone="Africa/Douala">
            <QueryClientProvider client={client}>
                <Session />
                {screen}
                <Toaster />
            </QueryClientProvider>
        </NextIntlClientProvider>
    );
}
