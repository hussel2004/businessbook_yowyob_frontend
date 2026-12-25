'use client';

import { useTranslations } from 'next-intl';
import { ExternalLink, Facebook, Instagram, Linkedin, MessageCircle, Send, Twitter, Youtube, type LucideIcon } from 'lucide-react';
import type { ClickType } from '@/lib/api/analytics';
import { contactUrl, networkName, SOCIAL_TYPES } from '@/lib/utils/contacts';

interface OrgSocialLinksProps {
    contacts: { id: string; contactType: string; value: string; label?: string }[];
    onTrack?: (type: ClickType) => void;
    className?: string;
}

const ICONS: Record<string, LucideIcon> = {
    facebook: Facebook,
    instagram: Instagram,
    linkedin: Linkedin,
    twitter: Twitter,
    youtube: Youtube,
    whatsapp: MessageCircle,
    telegram: Send,
};

export function OrgSocialLinks({ contacts, onTrack, className }: OrgSocialLinksProps) {
    const t = useTranslations('business');
    const social = contacts.flatMap((c) => {
        const url = SOCIAL_TYPES.includes(c.contactType) ? contactUrl(c.contactType, c.value) : undefined;
        return url ? [{ ...c, url }] : [];
    });
    if (social.length === 0) return null;

    return (
        <ul className={className ?? 'flex flex-wrap gap-2'} aria-label={t('socialNetworks')}>
            {social.map(({ id, contactType, url }) => {
                const Icon = ICONS[contactType] ?? ExternalLink;
                return (
                    <li key={id}>
                        <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => contactType === 'whatsapp' && onTrack?.('whatsapp')}
                            className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                        >
                            <Icon className="h-4 w-4" aria-hidden /> {networkName(contactType)}
                        </a>
                    </li>
                );
            })}
        </ul>
    );
}
