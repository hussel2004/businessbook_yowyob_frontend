interface CategoryNode {
    id: string;
    parentId: string | null;
}

/** Chaque catégorie suivie de ses sous-catégories, dans l'ordre reçu. */
export function byCategoryTree<T extends CategoryNode>(categories: T[]): T[] {
    const ids = new Set(categories.map((c) => c.id));
    const roots = categories.filter((c) => !c.parentId || !ids.has(c.parentId));
    return roots.flatMap((root) => [root, ...categories.filter((c) => c.parentId === root.id)]);
}

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Recherche dans une liste déjà chargée, sans tenir compte des accents ni des majuscules. */
export const matchesText = (text: string, search: string) => plain(text).includes(plain(search));
