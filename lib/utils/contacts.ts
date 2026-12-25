import { safeExternalUrl } from './links';

const SOCIAL_SITES: Record<string, string> = {
    facebook: 'https://facebook.com/',
    instagram: 'https://instagram.com/',
    linkedin: 'https://linkedin.com/company/',
    twitter: 'https://x.com/',
    youtube: 'https://youtube.com/',
    telegram: 'https://t.me/',
    tiktok: 'https://tiktok.com/@',
};

/** Réseaux et messageries, montrés à part du téléphone et de l'e-mail. */
export const SOCIAL_TYPES = [...Object.keys(SOCIAL_SITES), 'whatsapp'];

/** Types proposés à la saisie, du plus direct au plus social */
export const CONTACT_TYPES = ['phone', 'whatsapp', 'email', ...Object.keys(SOCIAL_SITES)];

const NAMES: Record<string, string> = { whatsapp: 'WhatsApp', linkedin: 'LinkedIn', youtube: 'YouTube', tiktok: 'TikTok', twitter: 'X' };

/** Nom propre d'un réseau ; téléphone, e-mail et site se traduisent */
export const networkName = (type: string) => NAMES[type] ?? type.charAt(0).toUpperCase() + type.slice(1);

/** Lien d'un moyen de contact saisi par une entreprise : adresse complète ou simple nom de compte. */
export function contactUrl(type: string, value: string): string | undefined {
    const text = value.trim();
    if (type === 'phone') return `tel:${text.replace(/[^+\d]/g, '')}`;
    if (type === 'email') return `mailto:${text}`;
    if (type === 'whatsapp') return `https://wa.me/${text.replace(/\D/g, '')}`;
    const site = SOCIAL_SITES[type];
    return site && !/^https?:|\./i.test(text) ? site + encodeURIComponent(text.replace(/^@/, '')) : safeExternalUrl(text);
}
