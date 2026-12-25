'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { BadgeCheck, Ban, Rocket, RotateCcw } from 'lucide-react';

import { AdminList } from '@/components/features/admin/admin-list';
import { ReasonDialog } from '@/components/features/admin/reason-dialog';
import { BusinessLogo } from '@/components/features/organizations/business-logo';
import { PageTitle } from '@/components/layout/page-title';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { DropdownContent, DropdownItem, DropdownMenu, DropdownTrigger } from '@/components/ui/dropdown-menu';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { featureBusiness, getBusinesses, reactivateBusiness, setBusinessVerified, suspendBusiness } from '@/lib/api/admin';
import { useAction } from '@/lib/hooks/use-action';
import { useFormat } from '@/lib/hooks/use-format';
import { cn } from '@/lib/utils/cn';
import type { AdminBusiness } from '@/types/admin';

const FILTERS = {
    all: {},
    unverified: { verified: false },
    verified: { verified: true },
    suspended: { status: 'suspended' },
} as const satisfies Record<string, Partial<Parameters<typeof getBusinesses>[0]>>;
const FILTER_NAMES = Object.keys(FILTERS) as (keyof typeof FILTERS)[];
const refresh = [['admin'], ['organization'], ['search']];
const MAX_DAYS = 365;

/** Entreprises inscrites : badge « vérifiée », mise en avant offerte, suspension. */
export default function BusinessesPage() {
    const t = useTranslations('admin.businesses');
    const f = useFormat();
    const [dialog, setDialog] = useState<{ action: 'suspend' | 'feature'; business: AdminBusiness } | null>(null);
    const closeDialog = () => setDialog(null);
    const suspend = useAction(({ id, reason }: { id: string; reason: string }) => suspendBusiness(id, reason), { refresh, done: t('done.suspended'), onDone: closeDialog });
    const reactivate = useAction(reactivateBusiness, { refresh, done: t('done.reactivated') });
    const verify = useAction(({ id, verified }: { id: string; verified: boolean }) => setBusinessVerified(id, verified), {
        refresh, done: (_result, { verified }) => t(verified ? 'done.verified' : 'done.unverified'),
    });

    return (
        <div className="space-y-6">
            <PageTitle title={t('title')} description={t('text')} />
            <AdminList<AdminBusiness, keyof typeof FILTERS>
                name="businesses"
                filterLabel={t('title')}
                filters={FILTER_NAMES.map((value) => ({ value, label: t(`filter.${value}`) }))}
                searchLabel={t('search')}
                fetchPage={({ filter, ...query }) => getBusinesses({ ...query, ...FILTERS[filter] })}
                empty={t('none')}
            >
                {(business) => {
                    const suspended = business.status === 'suspended';
                    return (
                        <div className="flex flex-wrap items-center gap-4">
                            <BusinessLogo name={business.longName} url={business.logoUrl} className="h-12 w-12" />
                            <div className="min-w-0 flex-1 basis-60 text-sm text-muted-foreground">
                                <div className="flex flex-wrap items-center gap-2 text-base font-semibold text-foreground">
                                    {suspended ? business.longName : <Link href={`/business/${business.slug}`} className="hover:underline">{business.longName}</Link>}
                                    {suspended && <Badge variant="destructive">{t('suspended')}</Badge>}
                                    {business.isVerified && <Badge variant="success">{t('verified')}</Badge>}
                                    {business.isFeatured && (
                                        <Badge variant="info">{business.featuredUntil ? t('featuredUntil', { date: f.date(business.featuredUntil) }) : t('featured')}</Badge>
                                    )}
                                    {!business.kernelLinked && <Badge variant="outline">{t('notLinked')}</Badge>}
                                </div>
                                <p className="truncate">{[business.ownerName, business.ownerEmail].filter(Boolean).join(' · ')}</p>
                                <p>
                                    {[
                                        business.categoryName,
                                        business.city,
                                        t('since', { date: f.date(business.createdAt) }),
                                        t('views', { count: business.viewsThisMonth }),
                                        business.averageRating && t('rating', { rating: f.rating(business.averageRating), count: business.reviewCount }),
                                    ].filter(Boolean).join(' · ')}
                                </p>
                            </div>
                            <DropdownMenu>
                                <DropdownTrigger className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-2')}>
                                    {t('actions')}<span className="sr-only"> : {business.longName}</span>
                                </DropdownTrigger>
                                <DropdownContent align="end" className="w-64">
                                    <DropdownItem className="gap-2" onClick={() => verify.mutate({ id: business.id, verified: !business.isVerified })}>
                                        <BadgeCheck className="h-4 w-4" aria-hidden /> {t(business.isVerified ? 'unverify' : 'verify')}
                                    </DropdownItem>
                                    {!suspended && (
                                        <DropdownItem className="gap-2" onClick={() => setDialog({ action: 'feature', business })}>
                                            <Rocket className="h-4 w-4" aria-hidden /> {t('feature')}
                                        </DropdownItem>
                                    )}
                                    {suspended ? (
                                        <DropdownItem className="gap-2" onClick={() => reactivate.mutate(business.id)}>
                                            <RotateCcw className="h-4 w-4" aria-hidden /> {t('reactivate')}
                                        </DropdownItem>
                                    ) : (
                                        <DropdownItem className="gap-2" destructive onClick={() => setDialog({ action: 'suspend', business })}>
                                            <Ban className="h-4 w-4" aria-hidden /> {t('suspend')}
                                        </DropdownItem>
                                    )}
                                </DropdownContent>
                            </DropdownMenu>
                        </div>
                    );
                }}
            </AdminList>
            {dialog?.action === 'suspend' && (
                <ReasonDialog
                    title={t('suspendTitle', { name: dialog.business.longName })}
                    text={t('suspendText')}
                    confirmLabel={t('suspend')}
                    isLoading={suspend.isPending}
                    onConfirm={(reason) => suspend.mutate({ id: dialog.business.id, reason })}
                    onClose={closeDialog}
                />
            )}
            {dialog?.action === 'feature' && <FeatureDialog business={dialog.business} onClose={closeDialog} />}
        </div>
    );
}

function FeatureDialog({ business, onClose }: { business: AdminBusiness; onClose: () => void }) {
    const t = useTranslations('admin.businesses');
    const tCommon = useTranslations('common');
    const [days, setDays] = useState('30');
    const valid = /^\d+$/.test(days.trim()) && Number(days) >= 1 && Number(days) <= MAX_DAYS;
    const feature = useAction((count: number) => featureBusiness(business.id, count), {
        refresh, done: (_result, count) => t('done.featured', { count }), onDone: onClose,
    });
    return (
        <Modal open onOpenChange={onClose} size="sm">
            <form noValidate onSubmit={(e) => { e.preventDefault(); if (valid) feature.mutate(Number(days)); }}>
                <ModalHeader><ModalTitle>{t('featureTitle', { name: business.longName })}</ModalTitle></ModalHeader>
                <ModalBody>
                    <Field id="days" label={t('days')} hint={t('daysHint')} error={valid ? undefined : t('daysInvalid', { max: MAX_DAYS })}>
                        <Input id="days" inputMode="numeric" autoFocus value={days} onChange={(e) => setDays(e.target.value)} error={!valid} />
                    </Field>
                </ModalBody>
                <ModalFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose} disabled={feature.isPending}>{tCommon('cancel')}</Button>
                    <Button type="submit" disabled={!valid} isLoading={feature.isPending}>{t('feature')}</Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
