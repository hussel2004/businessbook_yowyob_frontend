import '@testing-library/jest-dom';
import { toHaveNoViolations } from 'jest-axe';
import { toast } from 'react-hot-toast';

import { useAuthStore } from '@/lib/auth/auth-store';
import { unexpected } from './test/support';

expect.extend(toHaveNoViolations);

// Ce que jsdom ne fournit pas
Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({ matches: false, media: query, addEventListener: () => { }, removeEventListener: () => { } }),
});
global.ResizeObserver = class ResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
};

/** L'adresse de la page fait foi, comme dans Next : la changer met à jour les écrans qui la lisent. */
jest.mock('next/navigation', () => {
    const { useMemo, useSyncExternalStore } = jest.requireActual('react');
    const { act } = jest.requireActual('@testing-library/react');
    const { history, location } = window;
    const readers = new Set<() => void>();
    for (const name of ['pushState', 'replaceState'] as const) {
        const change = history[name].bind(history);
        history[name] = (...args) => {
            change(...args);
            act(() => readers.forEach((read) => read()));
        };
    }
    const useAddress = () => new URL(useSyncExternalStore(
        (read: () => void) => { readers.add(read); return () => { readers.delete(read); }; },
        () => location.href, () => location.href));
    const router = {
        push: (url: string) => history.pushState(null, '', url),
        replace: (url: string) => history.replaceState(null, '', url),
        back: jest.fn(), refresh: jest.fn(), prefetch: jest.fn(),
    };
    return {
        useRouter: () => router,
        usePathname: () => useAddress().pathname,
        useSearchParams: () => { const { search } = useAddress(); return useMemo(() => new URLSearchParams(search), [search]); },
        useParams: () => ({}),
        useSelectedLayoutSegment: () => null,
        redirect: router.replace,
        notFound: () => { throw new Error('NEXT_NOT_FOUND'); },
    };
});

afterEach(() => {
    toast.remove();
    localStorage.clear();
    useAuthStore.getState().logout();
    const forgotten = unexpected.splice(0);
    if (forgotten.length > 0) throw new Error(`Requêtes non prévues par le test : ${forgotten.join(', ')}`);
});
