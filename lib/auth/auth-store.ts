import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User } from '@/types/user';
import { clearAccessToken, getAccessToken, SESSION_EXPIRED_EVENT } from './storage';

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    /** Vrai tant que la session enregistrée n'a pas été relue. */
    isLoading: boolean;
    /** La session s'est terminée d'elle-même : la page de connexion l'explique. */
    sessionExpired: boolean;

    setUser: (user: User) => void;
    /** Déconnexion voulue. */
    logout: () => void;
    /** Le jeton n'est plus là, ou n'est plus accepté. */
    expire: () => void;
}

const SIGNED_OUT = { user: null, isAuthenticated: false, isLoading: false };

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            ...SIGNED_OUT,
            isLoading: true,
            sessionExpired: false,

            setUser: (user) => set({ user, isAuthenticated: true, isLoading: false, sessionExpired: false }),
            logout: () => {
                clearAccessToken();
                set({ ...SIGNED_OUT, sessionExpired: false });
            },
            expire: () => {
                clearAccessToken();
                set((state) => ({ ...SIGNED_OUT, sessionExpired: state.isAuthenticated || state.sessionExpired }));
            },
        }),
        {
            name: 'businessbook-auth',
            storage: createJSONStorage(() => localStorage),
            partialize: ({ user, isAuthenticated }) => ({ user, isAuthenticated }),
            // <Session /> la relit après le premier affichage, qui doit être le même que celui du serveur
            skipHydration: true,
            onRehydrateStorage: () => (state) => {
                if (!state) return;
                if (!getAccessToken()) state.expire();
                else if (state.user) state.setUser(state.user);
            },
        }
    )
);

if (typeof window !== 'undefined') {
    window.addEventListener(SESSION_EXPIRED_EVENT, () => useAuthStore.getState().expire());
}

/** Droits d'administration de la plateforme, tels que le kernel les donne. */
export const selectIsAdmin = (state: AuthState) => !!state.user?.isPlatformAdmin || !!state.user?.isPlatformSuperAdmin;
