'use client';

import { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { ChevronDown, Clock, Mail, MapPin, Navigation, Phone } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';
import type { Agency } from '@/lib/api/public';
import type { ClickType } from '@/lib/api/analytics';
import { cn } from '@/lib/utils/cn';
import { directionsUrl } from '@/lib/utils/links';
import { hoursText, nowThere } from '@/lib/utils/opening-hours';
import { OpenBadge, OpeningHoursTable } from './opening-hours';

const AgencyMap = dynamic(() => import('./agency-map'), {
    loading: () => <div className="h-full w-full animate-pulse bg-muted" />,
    ssr: false,
});

function AgencyCard({ agency, onTrack }: { agency: Agency; onTrack?: (type: ClickType) => void }) {
    const t = useTranslations('business');
    const [showHours, setShowHours] = useState(false);
    const { address, contacts = [], openingHours = [] } = agency;
    const today = openingHours.find((h) => (h.dayOfWeek || 7) === nowThere().day);
    const directions = directionsUrl(address);

    return (
        <article className="flex flex-col overflow-hidden rounded-xl border bg-card">
            {address?.latitude != null && address.longitude != null && (
                <div className="relative z-0 h-44 border-b"><AgencyMap agency={agency} className="rounded-none" /></div>
            )}
            <div className="flex flex-1 flex-col gap-3 p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                    <h4 className="text-base font-semibold">
                        <Link href={`/agency/${agency.id}`} className="hover:text-primary hover:underline">{agency.name}</Link>
                        {agency.isHeadquarters && <span className="block text-xs font-normal text-muted-foreground">{t('headquarters')}</span>}
                    </h4>
                    <OpenBadge hours={openingHours} className="mt-1" />
                </div>

                {address && (
                    <p className="flex gap-2 text-muted-foreground">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                        <span>{[address.streetLine1, address.streetLine2, address.neighborhood, address.city].filter(Boolean).join(', ')}</span>
                    </p>
                )}
                {contacts.filter((c) => c.contactType === 'phone' || c.contactType === 'email').map((contact) => (
                    <a
                        key={contact.id}
                        href={`${contact.contactType === 'phone' ? 'tel' : 'mailto'}:${contact.value}`}
                        onClick={() => onTrack?.(contact.contactType as ClickType)}
                        className="flex items-center gap-2 text-muted-foreground hover:text-primary"
                    >
                        {contact.contactType === 'phone' ? <Phone className="h-4 w-4 shrink-0" aria-hidden /> : <Mail className="h-4 w-4 shrink-0" aria-hidden />}
                        <span className="break-all">{contact.value}</span>
                    </a>
                ))}

                {openingHours.length > 0 && (
                    <div className="rounded-lg bg-muted/50">
                        <button
                            type="button"
                            onClick={() => setShowHours(!showHours)}
                            aria-expanded={showHours}
                            className="flex w-full items-center gap-2 p-3 text-left font-medium"
                        >
                            <Clock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                            <span className="flex-1">{t('todayHours', { hours: hoursText(today) || t('closedDay') })}</span>
                            <ChevronDown className={cn('h-4 w-4 transition-transform', showHours && 'rotate-180')} aria-hidden />
                        </button>
                        {showHours && <div className="border-t p-3"><OpeningHoursTable hours={openingHours} /></div>}
                    </div>
                )}

                {directions && (
                    <a
                        href={directions}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onTrack?.('directions')}
                        className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-auto w-full')}
                    >
                        <Navigation className="mr-2 h-4 w-4" aria-hidden /> {t('directions')}
                    </a>
                )}
            </div>
        </article>
    );
}

interface OrgAgenciesProps {
    agencies: Agency[];
    onTrack?: (type: ClickType) => void;
}

export function OrgAgencies({ agencies, onTrack }: OrgAgenciesProps) {
    const t = useTranslations('business');
    if (!agencies || agencies.length === 0) return null;
    return (
        <section className="space-y-4">
            <h3 className="text-lg font-semibold">{t('ourAgencies')}</h3>
            <div className="grid gap-4 md:grid-cols-2">
                {agencies.map((agency) => <AgencyCard key={agency.id} agency={agency} onTrack={onTrack} />)}
            </div>
        </section>
    );
}
