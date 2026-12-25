/** Se connecter, s'inscrire et retrouver son compte. */
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';

import { EmailLinkForm } from '@/components/features/auth/email-link-form';
import { LoginForm } from '@/components/features/auth/login-form';
import { RegisterForm } from '@/components/features/auth/register-form';
import { ResetPasswordForm } from '@/components/features/auth/reset-password-form';
import { VerifyEmail } from '@/components/features/auth/verify-email';
import { get } from '@/lib/api/client';
import { useAuthStore } from '@/lib/auth/auth-store';
import { getAccessToken } from '@/lib/auth/storage';
import { person, refuse, sent, serve, show, signIn } from '@/test/support';

const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

const account = (contextId: string, ...names: string[]) => ({ contextId, organizations: names.map((displayName) => ({ displayName })) });
const session = { session: { accessToken: 'jeton', expiresInSeconds: 900 } };

describe('connexion', () => {
    const fill = () => { type('Adresse e-mail', ' awa@exemple.cm '); type('Mot de passe', 'DemoLocale123!'); press('Se connecter'); };

    it('ouvre la session et ramène où l’on était', async () => {
        const received = serve({
            'POST /auth/discover-contexts': { selectionToken: 's1', contexts: [account('c1')] },
            'POST /auth/select-context': session,
            'GET /auth/me': person(),
        });
        show(<LoginForm />, '/login?redirect=%2Forders%3Forder%3D7');
        fill();
        await waitFor(() => expect(window.location.pathname + window.location.search).toBe('/orders?order=7'));
        expect(sent(received, 'POST', '/auth/discover-contexts')[0]!.body).toEqual({ email: 'awa@exemple.cm', password: 'DemoLocale123!' });
        expect(sent(received, 'POST', '/auth/select-context')[0]!.body).toEqual({ selectionToken: 's1', contextId: 'c1' });
        expect(getAccessToken()).toBe('jeton');
        expect(useAuthStore.getState().user?.displayName).toBe('Awa Ndiaye');
    });

    it.each([
        ['mauvais mot de passe', refuse(401, { error: 'AUTH_X', message: 'Bad credentials' }), 'Adresse e-mail ou mot de passe incorrect.'],
        ['adresse sans compte', { selectionToken: 's', contexts: [] }, 'Adresse e-mail ou mot de passe incorrect.'],
        ['kernel muet', refuse(503, { error: 'KERNEL_UNAVAILABLE', message: 'timeout' }), 'Ce service est momentanément indisponible. Réessayez dans un moment.'],
        ['trop d’essais', refuse(429), 'Trop de tentatives. Patientez une minute, puis réessayez.'],
    ])('explique un refus : %s', async (_, answer, text) => {
        serve({ 'POST /auth/discover-contexts': answer });
        show(<LoginForm />, '/login');
        fill();
        expect(await screen.findByText(text)).toBeInTheDocument();
        expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });

    it('propose un nouveau lien si l’adresse n’est pas confirmée', async () => {
        serve({
            'POST /auth/discover-contexts': { selectionToken: 's', contexts: [account('c1')] },
            'POST /auth/select-context': refuse(403, { error: 'EMAIL_NOT_VERIFIED', message: 'Email not verified' }),
        });
        show(<LoginForm />, '/login');
        fill();
        expect(await screen.findByRole('link', { name: 'Recevoir un nouveau lien' })).toHaveAttribute('href', '/resend-verification');
    });

    it('laisse choisir quand l’adresse ouvre plusieurs comptes', async () => {
        const received = serve({
            'POST /auth/discover-contexts': { selectionToken: 's', contexts: [account('c1', 'Salon Awa', 'Boutique Awa'), account('c2')] },
            'POST /auth/select-context': session,
            'GET /auth/me': person(),
        });
        show(<LoginForm />, '/login');
        fill();
        fireEvent.click(await screen.findByRole('button', { name: 'Compte personnel' }));
        await waitFor(() => expect(sent(received, 'POST', '/auth/select-context')[0]?.body.contextId).toBe('c2'));
        expect(screen.getByRole('button', { name: 'Salon Awa, Boutique Awa' })).toBeInTheDocument();
    });

    it('ne part pas avec une adresse ou un mot de passe manquant', async () => {
        const received = serve({});
        show(<LoginForm />, '/login');
        press('Se connecter');
        expect(await screen.findByText('Indiquez une adresse e-mail valide.')).toBeInTheDocument();
        expect(screen.getByText('Indiquez votre mot de passe.')).toBeInTheDocument();
        expect(received).toEqual([]);
    });

    it('une session refusée par le serveur se termine, et la page de connexion le dit', async () => {
        serve({ 'GET /orders/mine': refuse(401) });
        signIn();
        show(<LoginForm />, '/login');
        await act(() => expect(get('/orders/mine')).rejects.toMatchObject({ status: 401 }));
        expect(await screen.findByText(/Votre session est terminée/)).toBeInTheDocument();
        expect(getAccessToken()).toBeNull();
    });

    it('se déconnecter pendant que la page charge ne reconnecte pas', async () => {
        let answer: (user: unknown) => void = () => { };
        serve({ 'GET /auth/me': () => new Promise((resolve) => { answer = resolve; }) });
        signIn();
        show(<LoginForm />, '/login');
        await waitFor(() => expect(answer).toHaveLength(1));
        act(() => useAuthStore.getState().logout());
        await act(async () => answer(person()));
        expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });
});

describe('inscription', () => {
    const fill = () => {
        type('Prénom', 'Awa'); type('Nom', 'Ndiaye'); type('Adresse e-mail', 'awa@exemple.cm');
        type(/^Nom d'utilisateur/, 'awa.n'); type('Mot de passe', 'DemoLocale123!');
        fireEvent.click(screen.getByRole('checkbox'));
    };

    it('crée le compte puis demande de confirmer l’adresse', async () => {
        const received = serve({ 'POST /auth/sign-up': null });
        show(<RegisterForm />, '/register');
        fill();
        press('Créer un compte');
        expect(await screen.findByRole('heading', { name: 'Confirmez votre adresse' })).toBeInTheDocument();
        expect(screen.getByText('awa@exemple.cm')).toBeInTheDocument();
        expect(received.find((r) => r.url === '/auth/sign-up')!.body).toEqual({
            accountType: 'VISITOR', firstName: 'Awa', lastName: 'Ndiaye', email: 'awa@exemple.cm', username: 'awa.n', password: 'DemoLocale123!',
        });
    });

    it('sait qu’on vient inscrire une entreprise', () => {
        serve({});
        show(<RegisterForm />, '/register?redirect=%2Forganizations%2Fcreate');
        expect(screen.getByRole('radio', { name: /Faire connaître mon entreprise/ })).toBeChecked();
        expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute('href', '/login?redirect=%2Forganizations%2Fcreate');
    });

    it('dit ce qui manque avant d’envoyer', async () => {
        const received = serve({});
        show(<RegisterForm />, '/register');
        type('Mot de passe', 'faible');
        press('Créer un compte');
        for (const text of ['Indiquez votre prénom.', 'Indiquez votre nom.', 'Indiquez une adresse e-mail valide.', 'Le mot de passe doit suivre toutes ces règles :', 'Acceptez les conditions pour continuer.']) {
            expect(await screen.findByText(text)).toBeInTheDocument();
        }
        expect(received).toEqual([]);
    });

    it('signale une adresse déjà prise', async () => {
        serve({ 'POST /auth/sign-up': refuse(409, { error: 'KERNEL_REFUSED', message: 'duplicate' }) });
        show(<RegisterForm />, '/register');
        fill();
        press('Créer un compte');
        expect(await screen.findByText(/déjà pris/)).toBeInTheDocument();
    });
});

describe('liens reçus par e-mail', () => {
    it('la demande ne dit jamais si l’adresse est connue', async () => {
        const received = serve({ 'POST /auth/forgot-password': null });
        show(<EmailLinkForm purpose="forgot" />, '/forgot-password');
        type('Adresse e-mail', 'inconnue@exemple.cm');
        press('Envoyer le lien');
        expect(await screen.findByText('inconnue@exemple.cm')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Regardez vos e-mails' }).parentElement).toHaveTextContent('a un compte');
        expect(received[0]!.body).toEqual({ email: 'inconnue@exemple.cm' });
    });

    it('confirme l’adresse une seule fois à l’ouverture', async () => {
        const received = serve({ 'POST /auth/email-verification/confirm': null });
        show(<VerifyEmail />, '/verify-email?token=abc');
        expect(await screen.findByRole('heading', { name: 'Adresse confirmée' })).toBeInTheDocument();
        expect(received.map((r) => r.body)).toEqual([{ verificationToken: 'abc' }]);
    });

    it('un lien usé mène à une issue, une panne se réessaie', async () => {
        let answer: unknown = refuse(400, { error: 'KERNEL_REFUSED' });
        serve({ 'POST /auth/email-verification/confirm': () => answer });
        const { unmount } = show(<VerifyEmail />, '/verify-email?token=abc');
        expect(await screen.findByRole('link', { name: 'Recevoir un nouveau lien' })).toBeInTheDocument();
        unmount();

        answer = refuse(503, { error: 'KERNEL_UNAVAILABLE' });
        show(<VerifyEmail />, '/verify-email?token=abc');
        const retry = await screen.findByRole('button', { name: 'Réessayer' });
        answer = null;
        fireEvent.click(retry);
        expect(await screen.findByRole('heading', { name: 'Adresse confirmée' })).toBeInTheDocument();
    });

    it('enregistre le nouveau mot de passe, ou dit que le lien n’est plus valable', async () => {
        let answer: unknown = refuse(400, { error: 'KERNEL_REFUSED', message: 'token expired' });
        const received = serve({ 'POST /auth/reset-password': () => answer });
        const { unmount } = show(<ResetPasswordForm />, '/reset-password?token=t1');
        const save = () => { type('Nouveau mot de passe', 'DemoLocale123!'); press('Enregistrer le mot de passe'); };
        save();
        expect(await screen.findByRole('heading', { name: 'Ce lien n\'est plus valable' })).toBeInTheDocument();
        unmount();

        answer = null;
        show(<ResetPasswordForm />, '/reset-password?token=t2');
        save();
        expect(await screen.findByRole('heading', { name: 'Mot de passe enregistré' })).toBeInTheDocument();
        expect(received.at(-1)!.body).toEqual({ resetToken: 't2', newPassword: 'DemoLocale123!' });
    });

    it('sans jeton, pas de formulaire', () => {
        serve({});
        show(<ResetPasswordForm />, '/reset-password');
        expect(screen.queryByLabelText('Nouveau mot de passe')).toBeNull();
        expect(within(screen.getByRole('heading').parentElement!.parentElement!).getByRole('link')).toHaveAttribute('href', '/forgot-password');
    });
});
