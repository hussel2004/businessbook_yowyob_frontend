import { get, post } from './client';
import { setAccessToken } from '@/lib/auth/storage';
import type { KernelAccount, SignInAccounts, User } from '@/types/user';

/** Comptes ouverts par cette adresse et ce mot de passe ; presque toujours un seul. */
export const findAccounts = (email: string, password: string) =>
    post<SignInAccounts>('/auth/discover-contexts', { email, password });

/** Ouvre la session d'un compte et rend la personne connectée. */
export async function openSession(selectionToken: string, account: KernelAccount): Promise<User> {
    const { session } = await post<{ session: { accessToken: string; expiresInSeconds: number } }>(
        '/auth/select-context', { selectionToken, contextId: account.contextId });
    setAccessToken(session.accessToken, session.expiresInSeconds);
    return getCurrentUser();
}

export const getCurrentUser = () => get<User>('/auth/me');

export interface SignUpInput {
    email: string;
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    accountType: User['accountType'];
}

export const signUp = (input: SignUpInput) => post<void>('/auth/sign-up', input);

export const requestPasswordReset = (email: string) => post<void>('/auth/forgot-password', { email });

export const resetPassword = (resetToken: string, newPassword: string) =>
    post<void>('/auth/reset-password', { resetToken, newPassword });

export const confirmEmail = (verificationToken: string) => post<void>('/auth/email-verification/confirm', { verificationToken });

export const resendConfirmation = (email: string) => post<void>('/auth/email-verification/resend', { email });
