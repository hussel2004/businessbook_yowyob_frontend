import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from './auth-store';

/** Ferme la session et oublie tout ce qui a été chargé pour cette personne. */
export function useLogout() {
    const router = useRouter();
    const queryClient = useQueryClient();
    return () => {
        useAuthStore.getState().logout();
        queryClient.clear();
        router.push('/login');
    };
}
