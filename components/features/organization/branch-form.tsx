'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CityInput } from '@/components/ui/city-input';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/api/client';
import { createAgency, updateAgency } from '@/lib/api/organization';
import type { Agency, CreateAddressInput } from '@/types/organization';
import { ContactFields, filledContacts, type ContactValue } from './contact-fields';

const LocationPicker = dynamic(() => import('@/components/features/map/location-picker'), {
    loading: () => <div className="h-72 animate-pulse rounded-lg bg-muted" />,
    ssr: false,
});

export const BRANCH_TYPES = ['store', 'office', 'warehouse', 'factory', 'other'] as const;
const COUNTRIES = ['CM', 'GA', 'TD', 'CG', 'GQ', 'CF'] as const;

type AddressText = 'streetLine1' | 'neighborhood' | 'city' | 'landmark' | 'directions';

interface BranchFormProps {
    organizationId: string;
    /** Absente pour une nouvelle agence */
    branch?: Agency;
    /** La première agence est le siège */
    isFirst: boolean;
    onSaved: () => void;
    onClose: () => void;
}

export function BranchForm({ organizationId, branch, isFirst, onSaved, onClose }: BranchFormProps) {
    const t = useTranslations('branches');
    const tCommon = useTranslations('common');
    const [name, setName] = useState(branch?.name ?? '');
    const [type, setType] = useState(branch?.agencyType === 'headquarters' ? 'office' : branch?.agencyType ?? 'store');
    const [isHeadquarters, setHeadquarters] = useState(branch?.isHeadquarters ?? isFirst);
    const [address, setAddress] = useState({
        streetLine1: branch?.address?.streetLine1 ?? '',
        neighborhood: branch?.address?.neighborhood ?? '',
        city: branch?.address?.city ?? '',
        landmark: branch?.address?.landmark ?? '',
        directions: branch?.address?.directions ?? '',
        countryCode: branch?.address?.countryCode ?? 'CM',
        latitude: branch?.address?.latitude ?? undefined,
        longitude: branch?.address?.longitude ?? undefined,
    });
    const [contacts, setContacts] = useState<ContactValue[]>(branch?.contacts?.length ? branch.contacts : [{ contactType: 'phone', value: '' }]);
    const [tried, setTried] = useState(false);
    const nameMissing = !name.trim(), cityMissing = !address.city.trim();

    const save = useMutation({
        mutationFn: () => {
            const data = {
                name: name.trim(),
                agencyType: type,
                isHeadquarters,
                address: { ...address, addressType: 'office', isDefault: isHeadquarters, isPublic: true } satisfies CreateAddressInput,
                contacts: filledContacts(contacts),
            };
            return branch ? updateAgency(branch.id, data) : createAgency(organizationId, data);
        },
        onSuccess: () => { onSaved(); onClose(); },
    });
    const text = (field: AddressText) => ({
        id: `branch-${field}`,
        value: address[field],
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setAddress({ ...address, [field]: e.target.value }),
    });
    const point = address.latitude != null && address.longitude != null ? { lat: address.latitude, lng: address.longitude } : null;

    return (
        <Modal open onOpenChange={onClose} size="lg">
            <form
                noValidate
                onSubmit={(e) => {
                    e.preventDefault();
                    setTried(true);
                    if (nameMissing || cityMissing) document.getElementById(nameMissing ? 'branch-name' : 'branch-city')?.focus();
                    else save.mutate();
                }}
            >
                <ModalHeader><ModalTitle>{t(branch ? 'edit' : 'add')}</ModalTitle></ModalHeader>
                <ModalBody className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="branch-name" label={t('name')} error={tried && nameMissing ? t('nameMissing') : undefined}>
                            <Input id="branch-name" maxLength={255} placeholder={t('nameExample')} value={name} onChange={(e) => setName(e.target.value)} error={tried && nameMissing} />
                        </Field>
                        <Field id="branch-type" label={t('type')}>
                            <Select id="branch-type" value={type} onChange={(e) => setType(e.target.value)}>
                                {BRANCH_TYPES.map((x) => <option key={x} value={x}>{t(`types.${x}`)}</option>)}
                            </Select>
                        </Field>
                    </div>
                    <Switch checked={isHeadquarters} onCheckedChange={setHeadquarters} label={t('headquarters')} />

                    <fieldset className="space-y-4">
                        <legend className="mb-3 font-semibold">{t('address')}</legend>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field id="branch-city" label={t('city')} error={tried && cityMissing ? t('cityMissing') : undefined}>
                                <CityInput {...text('city')} error={tried && cityMissing} />
                            </Field>
                            <Field id="branch-neighborhood" label={t('neighborhood')} optional><Input {...text('neighborhood')} /></Field>
                            <Field id="branch-streetLine1" label={t('street')} optional><Input {...text('streetLine1')} /></Field>
                            <Field id="branch-landmark" label={t('landmark')} optional><Input {...text('landmark')} placeholder={t('landmarkExample')} /></Field>
                            <Field id="branch-country" label={t('country')}>
                                <Select id="branch-country" value={address.countryCode} onChange={(e) => setAddress({ ...address, countryCode: e.target.value })}>
                                    {COUNTRIES.map((code) => <option key={code} value={code}>{t(`countries.${code}`)}</option>)}
                                </Select>
                            </Field>
                        </div>
                        <Field id="branch-directions" label={t('directions')} optional><Textarea {...text('directions')} rows={2} /></Field>
                    </fieldset>

                    <div className="space-y-3">
                        <div>
                            <p className="font-semibold">{t('position')}</p>
                            <p className="text-sm text-muted-foreground">{t('positionText')}</p>
                        </div>
                        <LocationPicker point={point} onPick={({ lat, lng }) => setAddress((a) => ({ ...a, latitude: lat, longitude: lng }))} />
                        {point && (
                            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                {t('positionSet', { lat: point.lat.toFixed(5), lng: point.lng.toFixed(5) })}
                                <Button type="button" variant="ghost" size="sm" onClick={() => setAddress({ ...address, latitude: undefined, longitude: undefined })}>
                                    <X className="mr-1 h-4 w-4" aria-hidden /> {t('positionClear')}
                                </Button>
                            </p>
                        )}
                    </div>

                    <div className="space-y-3">
                        <p className="font-semibold">{t('contacts')}</p>
                        <ContactFields value={contacts} onChange={setContacts} />
                    </div>
                    {save.error && <Alert variant="error"><AlertDescription>{errorMessage(save.error, tCommon('error'))}</AlertDescription></Alert>}
                </ModalBody>
                <ModalFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                    <Button type="submit" isLoading={save.isPending}>{tCommon('save')}</Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
