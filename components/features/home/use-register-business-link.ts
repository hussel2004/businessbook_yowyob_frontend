import { useAuthStore } from '@/lib/auth/auth-store';

/** Inscrire son entreprise : directement si l'on est connecté, sinon après avoir créé un compte. */
export function useRegisterBusinessLink() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return isAuthenticated ? '/organizations/create' : '/register?redirect=/organizations/create';
}
