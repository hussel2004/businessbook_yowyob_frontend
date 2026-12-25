'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { CheckoutModal } from '@/components/features/billing/checkout-modal';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { FilterBar } from '@/components/ui/filter-bar';
import { ImageUpload } from '@/components/ui/image-upload';
import { Input } from '@/components/ui/input';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { checkoutAd, confirmAd, getBillingCatalog, type AdPlacementCode } from '@/lib/api/billing';
import { useFormat } from '@/lib/hooks/use-format';
import { safeExternalUrl } from '@/lib/utils/links';

interface AdFormProps {
    organization: { id: string; slug: string };
    /** La publicité est créée, payée ou non */
    onCreated: () => void;
    onPaid: () => void;
    onClose: () => void;
}

/** Une adresse web complète, ou undefined. « mon-site.cm » est accepté, « bonjour » non. */
function webAddress(text: string): string | undefined {
    const url = safeExternalUrl(text);
    return url && /^https?:\/\/[^/]+\.[^/]+/.test(url) ? url : undefined;
}

/** Contenu, emplacement et durée d'une publicité, puis son paiement. */
export function AdForm({ organization, onCreated, onPaid, onClose }: AdFormProps) {
    const t = useTranslations('ads');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [imageUrl, setImageUrl] = useState<string>();
    const [destination, setDestination] = useState<'page' | 'link'>('page');
    const [link, setLink] = useState('');
    const [placement, setPlacement] = useState<AdPlacementCode>('HOME_SIDEBAR');
    const [days, setDays] = useState('7');
    const [submitted, setSubmitted] = useState(false);
    const [paying, setPaying] = useState(false);

    const { data: catalog } = useQuery({ queryKey: ['billing-catalog'], queryFn: getBillingCatalog });
    const duration = catalog?.adDurations.find((d) => String(d.days) === days) ?? catalog?.adDurations[0];
    const rate = catalog?.adPlacements.find((p) => p.placement === placement)?.dailyRate ?? 0;
    const full = rate * (duration?.days ?? 0);
    const total = full - Math.round((full * (duration?.discountPercent ?? 0)) / 100);

    const targetUrl = destination === 'page' ? `/business/${organization.slug}` : webAddress(link);
    const titleMissing = !title.trim();
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitted(true);
        if (!titleMissing && targetUrl && duration) setPaying(true);
    };

    if (paying && duration && targetUrl) {
        return (
            <CheckoutModal
                title={t('checkout')}
                lines={[
                    { label: t('form.title'), value: title },
                    { label: t('form.placement'), value: t(`placements.${placement}.name`) },
                    { label: t('form.duration'), value: t('days', { count: duration.days }) },
                ]}
                total={total}
                note={t('checkoutNote')}
                checkout={async (phone) => {
                    const order = await checkoutAd(organization.id, {
                        title: title.trim(), description: description.trim() || undefined, imageUrl, targetUrl, placement, days: duration.days,
                    }, phone);
                    onCreated();
                    return order;
                }}
                check={async (orderId) => (await confirmAd(organization.id, orderId)).paymentStatus ?? 'PENDING'}
                onPaid={onPaid}
                onClose={onClose}
            />
        );
    }

    return (
        <Modal open onOpenChange={onClose} size="lg">
            <ModalHeader><ModalTitle>{t('create')}</ModalTitle></ModalHeader>
            <form onSubmit={submit} noValidate>
                <ModalBody className="space-y-6">
                    <Field id="ad-title" label={t('form.title')} hint={t('form.titleHint')} error={submitted && titleMissing ? t('form.titleMissing') : undefined}>
                        <Input id="ad-title" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
                    </Field>
                    <Field id="ad-description" label={t('form.description')} optional>
                        <Textarea id="ad-description" rows={2} maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} />
                    </Field>
                    <div className="space-y-2">
                        <p className="text-sm font-medium">{t('form.image')} <span className="font-normal text-muted-foreground">({tCommon('optional')})</span></p>
                        <ImageUpload value={imageUrl} onChange={setImageUrl} category="ads" className="max-w-xs" />
                    </div>
                    <div className="space-y-2">
                        <p className="text-sm font-medium">{t('form.destination')}</p>
                        <FilterBar
                            label={t('form.destination')}
                            options={[{ value: 'page', label: t('form.ownPage') }, { value: 'link', label: t('form.otherLink') }]}
                            value={destination}
                            onChange={setDestination}
                        />
                        {destination === 'link' && (
                            <Field id="ad-link" label={t('form.link')} error={submitted && !targetUrl ? t('form.linkInvalid') : undefined}>
                                <Input id="ad-link" type="url" inputMode="url" placeholder="www.exemple.cm" value={link} onChange={(e) => setLink(e.target.value)} />
                            </Field>
                        )}
                    </div>

                    <fieldset className="space-y-2">
                        <legend className="mb-2 text-sm font-medium">{t('form.placement')}</legend>
                        {!catalog && <Skeleton className="h-40 rounded-lg" />}
                        {catalog?.adPlacements.map((offer) => (
                            <label key={offer.placement} className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-accent has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                                <input
                                    type="radio"
                                    name="placement"
                                    className="h-4 w-4 accent-primary"
                                    checked={placement === offer.placement}
                                    onChange={() => setPlacement(offer.placement)}
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-medium">{t(`placements.${offer.placement}.name`)}</span>
                                    <span className="block text-sm text-muted-foreground">{t(`placements.${offer.placement}.text`)}</span>
                                </span>
                                <span className="shrink-0 text-sm font-semibold tabular-nums">{t('perDay', { price: f.money(offer.dailyRate) })}</span>
                            </label>
                        ))}
                    </fieldset>
                    <div className="space-y-2">
                        <p className="text-sm font-medium">{t('form.duration')}</p>
                        <FilterBar
                            label={t('form.duration')}
                            options={(catalog?.adDurations ?? []).map((d) => ({
                                value: String(d.days),
                                label: d.discountPercent > 0 ? t('daysLess', { count: d.days, percent: d.discountPercent }) : t('days', { count: d.days }),
                            }))}
                            value={String(duration?.days ?? days)}
                            onChange={setDays}
                        />
                    </div>
                </ModalBody>
                <ModalFooter className="items-center gap-2 sm:justify-between">
                    <p className="text-sm">{tCommon('total')} <span className="ml-1 text-lg font-bold tabular-nums">{f.money(total)}</span></p>
                    <div className="flex gap-2">
                        <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                        <Button type="submit" disabled={!catalog}>{t('form.continue')}</Button>
                    </div>
                </ModalFooter>
            </form>
        </Modal>
    );
}
