/** Genres de notification émis par le serveur ; la liste peut grandir, d'où le repli sur une icône neutre. */
export interface Notification {
    id: string;
    type: string;
    title: string;
    body: string | null;
    /** Page de l'application à ouvrir */
    actionUrl: string | null;
    isRead: boolean;
    createdAt: string;
}
