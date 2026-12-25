'use client';

import { useTranslations } from 'next-intl';
import { Globe, Mail, MessageCircle, Phone, type LucideIcon } from 'lucide-react';
import type { ClickType } from '@/lib/api/analytics';
import type { Contact } from '@/lib/api/public';
import { contactUrl, SOCIAL_TYPES } from '@/lib/utils/contacts';
import { useContactTypeName } from './contact-fields';

const ICONS: Record<string, LucideIcon> = { phone: Phone, email: Mail, whatsapp: MessageCircle };
const TRACKED: Record<string, ClickType> = { phone: 'phone', email: 'email', whatsapp: 'whatsapp', website: 'website' };

/** Téléphones, e-mails et adresses de l'entreprise ; les réseaux sociaux sont en haut de la fiche. */
export function OrgContactListPublic({ contacts, onTrack }: { contacts: Contact[]; onTrack?: (type: ClickType) => void }) {
    const t = useTranslations('business');
    const nameOf = useContactTypeName();
    const shown = contacts.filter((c) => c.contactType === 'whatsapp' || !SOCIAL_TYPES.includes(c.contactType));
    if (shown.length === 0) return <p className="py-12 text-center text-muted-foreground">{t('noContacts')}</p>;

    return (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((contact) => {
                const Icon = ICONS[contact.contactType] ?? Globe;
                const url = contactUrl(contact.contactType, contact.value);
                const tracked = TRACKED[contact.contactType];
                return (
                    <li key={contact.id} className="flex items-start gap-4 rounded-xl border bg-card p-4">
                        <span className="rounded-full bg-primary/10 p-3 text-primary"><Icon className="h-5 w-5" aria-hidden /></span>
                        <div className="min-w-0">
                            <p className="text-sm text-muted-foreground">{contact.label || nameOf(contact.contactType)}</p>
                            {url ? (
                                <a
                                    href={url}
                                    {...(url.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
                                    onClick={() => tracked && onTrack?.(tracked)}
                                    className="break-words font-semibold hover:text-primary hover:underline"
                                >
                                    {contact.value}
                                </a>
                            ) : <p className="break-words font-semibold">{contact.value}</p>}
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
