import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UIState {
    /** Menu de gauche réduit à ses icônes, retenu d'une visite à l'autre */
    sidebarCollapsed: boolean;
    toggleSidebarCollapsed: () => void;
    /** Menu ouvert par-dessus la page, sur téléphone */
    mobileNavOpen: boolean;
    toggleMobileNav: () => void;
    closeMobileUI: () => void;
}

export const useUIStore = create<UIState>()(
    persist(
        (set) => ({
            sidebarCollapsed: false,
            toggleSidebarCollapsed: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
            mobileNavOpen: false,
            toggleMobileNav: () => set((state) => ({ mobileNavOpen: !state.mobileNavOpen })),
            closeMobileUI: () => set({ mobileNavOpen: false }),
        }),
        { name: 'businessbook-ui', partialize: ({ sidebarCollapsed }) => ({ sidebarCollapsed }) }
    )
);
