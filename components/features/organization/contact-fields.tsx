'use client';

import { useTranslations } from 'next-intl';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { CONTACT_TYPES, networkName } from '@/lib/utils/contacts';
import type { ContactInfo } from '@/types/organization';

export type ContactValue = Pick<ContactInfo, 'contactType' | 'value'> & Partial<Pick<ContactInfo, 'label' | 'isPrimary' | 'isPublic'>>;

const EXAMPLES: Record<string, string> = { phone: '+237 6 99 00 00 00', whatsapp: '+237 6 99 00 00 00', email: 'contact@exemple.cm' };

export function useContactTypeName() {
    const t = useTranslations('business.contactType');
    return (type: string) => {
        const common = (['phone', 'email', 'website', 'other'] as const).find((name) => name === type);
        return common ? t(common) : networkName(type);
    };
}

/** Lignes remplies, prêtes pour le serveur ; la première est le contact principal. */
export const filledContacts = (contacts: ContactValue[]) =>
    contacts.filter((c) => c.value.trim()).map((c, i) => ({ contactType: c.contactType, value: c.value.trim(), label: c.label || undefined, isPrimary: i === 0, isPublic: c.isPublic ?? true }));

/** Saisie de plusieurs contacts, une ligne chacun. */
export function ContactFields({ value, onChange }: { value: ContactValue[]; onChange: (contacts: ContactValue[]) => void }) {
    const t = useTranslations('contacts');
    const nameOf = useContactTypeName();
    const change = (index: number, part: Partial<ContactValue>) => onChange(value.map((c, i) => (i === index ? { ...c, ...part } : c)));
    // Un ancien type (site web, autre) reste affiché même s'il n'est plus proposé
    const types = (current: string) => (CONTACT_TYPES.includes(current) ? CONTACT_TYPES : [current, ...CONTACT_TYPES]);

    return (
        <div className="space-y-3">
            {value.map((contact, i) => (
                <div key={i} className="flex gap-2">
                    <Select className="w-32 sm:w-40" aria-label={t('type')} value={contact.contactType} onChange={(e) => change(i, { contactType: e.target.value as ContactValue['contactType'] })}>
                        {types(contact.contactType).map((type) => <option key={type} value={type}>{nameOf(type)}</option>)}
                    </Select>
                    <div className="min-w-0 flex-1">
                        <Input
                            aria-label={nameOf(contact.contactType)}
                            placeholder={EXAMPLES[contact.contactType] ?? t('accountExample')}
                            inputMode={contact.contactType === 'phone' || contact.contactType === 'whatsapp' ? 'tel' : 'text'}
                            maxLength={255}
                            value={contact.value}
                            onChange={(e) => change(i, { value: e.target.value })}
                        />
                    </div>
                    <Button type="button" variant="ghost" size="icon" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={t('remove', { type: nameOf(contact.contactType) })}><X className="h-4 w-4" /></Button>
                </div>
            ))}
            <Button type="button" variant="ghost" size="sm" className="-ml-3" onClick={() => onChange([...value, { contactType: value.length ? 'whatsapp' : 'phone', value: '' }])}>
                <Plus className="mr-1 h-4 w-4" aria-hidden /> {t('add')}
            </Button>
        </div>
    );
}
