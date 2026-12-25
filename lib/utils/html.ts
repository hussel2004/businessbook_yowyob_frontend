/** Pour les rares endroits qui prennent du HTML en texte (bulles de carte) : une saisie n'y devient jamais du code. */
export function escapeHtml(value: string | null | undefined): string {
    return (value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
