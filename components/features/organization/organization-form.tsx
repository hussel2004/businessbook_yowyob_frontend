'use client';

import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { TagInput } from '@/components/ui/tag-input';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/api/client';
import { createOrganization, updateOrganization, type OrganizationInput } from '@/lib/api/organization';
import { getCategoriesTree } from '@/lib/api/public';
import { myOrganizationsKey, type MyOrganization } from '@/lib/hooks/use-my-organizations';
import { safeExternalUrl } from '@/lib/utils/links';
import type { Organization } from '@/types/organization';
import { ContactFields, filledContacts, type ContactValue } from './contact-fields';

const STAFF = ['1-10', '11-50', '51-200', '200+'];
const REVENUE = ['0-10M', '10M-50M', '50M-200M', '200M+'];

interface FormValues {
    longName: string;
    shortName: string;
    tagline: string;
    description: string;
    categoryId: string;
    logoUrl: string;
    coverImageUrl: string;
    websiteUrl: string;
    keywords: string[];
    contacts: ContactValue[];
    legalForm: string;
    registrationNumber: string;
    taxNumber: string;
    yearFounded: string;
    employeeCountRange: string;
    annualRevenueRange: string;
    capital: string;
}

const numberOf = (text: string) => (text.trim() ? Number(text.replace(/\s/g, '').replace(',', '.')) : undefined);

interface OrganizationFormProps {
    /** Absente pour une nouvelle entreprise */
    organization?: MyOrganization;
    onSaved: (organization: Organization) => void;
}

/** Fiche d'une entreprise, à la création comme à la modification. Seuls le nom et la catégorie sont obligatoires. */
export function OrganizationForm({ organization, onSaved }: OrganizationFormProps) {
    const t = useTranslations('organizationForm');
    const tBusiness = useTranslations('business');
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    const { data: categories = [] } = useQuery({ queryKey: ['categories', 'tree'], queryFn: getCategoriesTree });
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormValues>({
        defaultValues: {
            longName: organization?.longName ?? '',
            shortName: organization?.shortName ?? '',
            tagline: organization?.tagline ?? '',
            description: organization?.description ?? '',
            categoryId: organization?.categoryId ?? '',
            logoUrl: organization?.logoUrl ?? '',
            coverImageUrl: organization?.coverImageUrl ?? '',
            websiteUrl: organization?.websiteUrl ?? '',
            keywords: organization?.keywords?.split(',').map((k) => k.trim()).filter(Boolean) ?? [],
            contacts: [{ contactType: 'phone', value: '' }],
            legalForm: organization?.legalForm ?? '',
            registrationNumber: organization?.registrationNumber ?? '',
            taxNumber: organization?.taxNumber ?? '',
            yearFounded: organization?.yearFounded?.toString() ?? '',
            employeeCountRange: organization?.employeeCountRange ?? '',
            annualRevenueRange: organization?.annualRevenueRange ?? '',
            capital: organization?.capital?.toString() ?? '',
        },
    });

    const save = useMutation({
        mutationFn: async ({ contacts, keywords, yearFounded, capital, websiteUrl, ...values }: FormValues) => {
            const input: OrganizationInput = {
                ...values,
                longName: values.longName.trim(),
                keywords: keywords.join(','),
                yearFounded: numberOf(yearFounded),
                capital: numberOf(capital),
                websiteUrl: safeExternalUrl(websiteUrl) ?? '',
            };
            const saved = organization
                ? await updateOrganization(organization.id, input)
                : await createOrganization({ ...input, contacts: filledContacts(contacts) });
            // La fiche de gestion se cherche dans mes entreprises : la liste doit être à jour avant d'y aller
            await queryClient.invalidateQueries({ queryKey: myOrganizationsKey });
            queryClient.invalidateQueries({ queryKey: ['organization'] });
            return saved;
        },
        onSuccess: onSaved,
    });

    const year = new Date().getFullYear();
    const check = {
        category: (v: string) => !!v || t('categoryMissing'),
        year: (v: string) => !v.trim() || (Number.isInteger(numberOf(v)) && numberOf(v)! >= 1800 && numberOf(v)! <= year) || t('yearInvalid', { year }),
        amount: (v: string) => !v.trim() || numberOf(v)! >= 0 || t('capitalInvalid'),
        website: (v: string) => !v.trim() || !!safeExternalUrl(v) || t('websiteInvalid'),
    };
    // Une erreur dans la partie repliée doit se voir
    const detailsOpen = !!(errors.yearFounded || errors.capital);

    return (
        <form onSubmit={handleSubmit((v) => save.mutate(v))} className="max-w-3xl space-y-8" noValidate>
            <section className="space-y-5 rounded-xl border bg-card p-5">
                <h2 className="text-lg font-semibold">{t('mainTitle')}</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field id="org-name" label={t('name')} error={errors.longName?.message}>
                        <Input id="org-name" maxLength={255} autoComplete="organization" error={!!errors.longName} {...register('longName', { validate: (v) => v.trim().length >= 2 || t('nameMissing') })} />
                    </Field>
                    <Field id="org-category" label={t('category')} error={errors.categoryId?.message}>
                        <Select id="org-category" value={watch('categoryId')} error={!!errors.categoryId} {...register('categoryId', { validate: check.category })}>
                            <option value="">{t('chooseCategory')}</option>
                            {categories.map((parent) => parent.children?.length ? (
                                <optgroup key={parent.id} label={parent.name}>
                                    <option value={parent.id}>{parent.name}</option>
                                    {parent.children.map((child) => <option key={child.id} value={child.id}>{child.name}</option>)}
                                </optgroup>
                            ) : <option key={parent.id} value={parent.id}>{parent.name}</option>)}
                        </Select>
                    </Field>
                </div>
                <Field id="org-tagline" label={t('tagline')} optional hint={t('taglineHint')}>
                    <Input id="org-tagline" maxLength={255} {...register('tagline')} />
                </Field>
                <Field id="org-description" label={t('description')} optional hint={t('descriptionHint')}>
                    <Textarea id="org-description" rows={5} {...register('description')} />
                </Field>
            </section>

            {!organization && (
                <section className="space-y-4 rounded-xl border bg-card p-5">
                    <div>
                        <h2 className="text-lg font-semibold">{t('contactsTitle')}</h2>
                        <p className="text-sm text-muted-foreground">{t('contactsText')}</p>
                    </div>
                    <ContactFields value={watch('contacts')} onChange={(contacts) => setValue('contacts', contacts)} />
                </section>
            )}

            <section className="space-y-4 rounded-xl border bg-card p-5">
                <h2 className="text-lg font-semibold">{t('imagesTitle')}</h2>
                <div className="grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
                    <div className="space-y-2">
                        <p className="text-sm font-medium">{t('logo')}</p>
                        <ImageUpload value={watch('logoUrl')} onChange={(url) => setValue('logoUrl', url ?? '')} category="logos" aspect="square" />
                    </div>
                    <div className="space-y-2">
                        <p className="text-sm font-medium">{t('cover')}</p>
                        <ImageUpload value={watch('coverImageUrl')} onChange={(url) => setValue('coverImageUrl', url ?? '')} category="covers" />
                    </div>
                </div>
            </section>

            <section className="space-y-5 rounded-xl border bg-card p-5">
                <h2 className="text-lg font-semibold">{t('findTitle')}</h2>
                <Field id="org-website" label={tBusiness('website')} optional error={errors.websiteUrl?.message}>
                    <Input id="org-website" inputMode="url" placeholder="www.exemple.cm" maxLength={500} error={!!errors.websiteUrl} {...register('websiteUrl', { validate: check.website })} />
                </Field>
                <Field id="org-keywords" label={t('keywords')} optional hint={t('keywordsHint')}>
                    <TagInput id="org-keywords" value={watch('keywords')} onChange={(tags) => setValue('keywords', tags)} placeholder={t('keywordsExample')} />
                </Field>
            </section>

            <details className="rounded-xl border bg-card" open={detailsOpen || undefined}>
                <summary className="cursor-pointer p-5 text-lg font-semibold">{t('detailsTitle')}</summary>
                <div className="grid gap-5 border-t p-5 sm:grid-cols-2">
                    <Field id="org-short" label={t('shortName')} optional hint={t('shortNameHint')}>
                        <Input id="org-short" maxLength={100} {...register('shortName')} />
                    </Field>
                    <Field id="org-year" label={tBusiness('yearFounded')} optional error={errors.yearFounded?.message}>
                        <Input id="org-year" inputMode="numeric" maxLength={4} error={!!errors.yearFounded} {...register('yearFounded', { validate: check.year })} />
                    </Field>
                    <Field id="org-legal" label={tBusiness('legalForm')} optional>
                        <Input id="org-legal" maxLength={100} placeholder="SARL, SA, ETS…" {...register('legalForm')} />
                    </Field>
                    <Field id="org-registration" label={tBusiness('registrationNumber')} optional>
                        <Input id="org-registration" maxLength={100} placeholder="RC/YAO/2020/B/…" {...register('registrationNumber')} />
                    </Field>
                    <Field id="org-tax" label={tBusiness('taxNumber')} optional>
                        <Input id="org-tax" maxLength={100} {...register('taxNumber')} />
                    </Field>
                    <Field id="org-staff" label={tBusiness('employees')} optional>
                        <Select id="org-staff" value={watch('employeeCountRange')} {...register('employeeCountRange')}>
                            <option value="">{t('notSaid')}</option>
                            {STAFF.map((range) => <option key={range} value={range}>{range}</option>)}
                        </Select>
                    </Field>
                    <Field id="org-revenue" label={tBusiness('revenue')} optional>
                        <Select id="org-revenue" value={watch('annualRevenueRange')} {...register('annualRevenueRange')}>
                            <option value="">{t('notSaid')}</option>
                            {REVENUE.map((range) => <option key={range} value={range}>{range} FCFA</option>)}
                        </Select>
                    </Field>
                    <Field id="org-capital" label={t('capital')} optional error={errors.capital?.message}>
                        <Input id="org-capital" inputMode="decimal" error={!!errors.capital} {...register('capital', { validate: check.amount })} />
                    </Field>
                </div>
            </details>

            {save.error && <Alert variant="error"><AlertDescription>{errorMessage(save.error, tCommon('error'))}</AlertDescription></Alert>}
            <Button type="submit" size="lg" isLoading={save.isPending}>{t(organization ? 'save' : 'create')}</Button>
        </form>
    );
}
