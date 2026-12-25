/** Images que le serveur accepte et que tous les navigateurs affichent. */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'];

/** Limite du serveur, vérifiée avant l'envoi pour ne pas gaspiller la connexion. */
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
