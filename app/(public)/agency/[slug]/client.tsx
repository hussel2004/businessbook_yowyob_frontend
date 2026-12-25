'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ArrowLeft, BadgeCheck, Building2, Clock, MapPin, Navigation, Phone } from 'lucide-react';

import { OpenBadge, OpeningHoursTable } from '@/components/features/organization/opening-hours';
import { OrgContactListPublic } from '@/components/features/organization/org-contact-list-public';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiException, errorMessage, get } from '@/lib/api/client';
import { ENDPOINTS, getAssetUrl } from '@/lib/api/endpoints';
import { getOrganizationById, type Agency } from '@/lib/api/public';
import { useTrack } from '@/lib/hooks/use-track';
import { directionsUrl } from '@/lib/utils/links';
import { cn } from '@/lib/utils/cn';

const AgencyMap = dynamic(() => import('@/components/features/organization/agency-map'), {
    loading: () => <div className="h-full w-full animate-pulse bg-muted" />,
    ssr: false,
});

function Block({ icon: Icon, title, children }: { icon: typeof Clock; title: string; children: React.ReactNode }) {
    return (
        <section className="space-y-4 rounded-xl border bg-card p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Icon className="h-5 w-5 text-primary" aria-hidden /> {title}</h2>
            {children}
        </section>
    );
}

/** Une agence : où elle est, quand elle ouvre, comment la joindre. On commande depuis la fiche de l'entreprise. */
export default function AgencyPageClient({ slug }: { slug: string }) {
    const t = useTranslations('business');
    const tCommon = useTranslations('common');
    const { data: agency, error } = useQuery({
        queryKey: ['agency', slug],
        queryFn: () => get<Agency>(ENDPOINTS.ORGANIZATIONS.AGENCY_BY_ID(slug)),
        retry: (count, e) => !(e instanceof ApiException && e.status === 404) && count < 2,
    });
    const { data: organization } = useQuery({
        queryKey: ['organization', agency?.organizationId],
        queryFn: () => getOrganizationById(agency!.organizationId),
        enabled: !!agency,
    });
    const track = useTrack(agency?.organizationId);

    if (error instanceof ApiException && error.status === 404) notFound();
    if (error) return <p role="alert" className="container-wrapper py-24 text-center text-muted-foreground">{errorMessage(error, tCommon('loadError'))}</p>;
    if (!agency) {
        return (
            <div className="container-wrapper space-y-4 py-8">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }

    const { address } = agency;
    const logo = getAssetUrl(agency.logoUrl || organization?.logoUrl);
    const directions = directionsUrl(address);
    const place = [
        [t('street'), [address?.streetLine1, address?.streetLine2].filter(Boolean).join(', ')],
        [t('neighborhood'), address?.neighborhood],
        [t('city'), [address?.postalCode, address?.city].filter(Boolean).join(' ')],
        [t('landmark'), address?.landmark],
        [t('access'), address?.directions],
    ].filter((line): line is [string, string] => !!line[1]);

    return (
        <div>
            <div className="border-b bg-muted/40">
                <div className="container-wrapper space-y-4 py-6">
                    {organization && (
                        <Link href={`/business/${organization.slug}`} className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
                            <ArrowLeft className="h-4 w-4" aria-hidden /> {organization.longName}
                            {organization.isVerified && <BadgeCheck className="h-4 w-4" aria-label={t('verified')} />}
                        </Link>
                    )}
                    <div className="flex items-start gap-4">
                        <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-card">
                            {logo
                                // eslint-disable-next-line @next/next/no-img-element
                                ? <img src={logo} alt="" className="h-full w-full object-cover" />
                                : <Building2 className="h-8 w-8 text-muted-foreground" aria-hidden />}
                        </span>
                        <div className="min-w-0 flex-1">
                            <h1 className="text-2xl font-bold">{agency.name}</h1>
                            {agency.isHeadquarters && <p className="text-sm text-muted-foreground">{t('headquarters')}</p>}
                            <OpenBadge hours={agency.openingHours} className="mt-1" />
                        </div>
                        {organization && (
                            <Link href={`/business/${organization.slug}`} className={cn(buttonVariants(), 'hidden sm:inline-flex')}>{t('seeBusiness')}</Link>
                        )}
                    </div>
                </div>
            </div>

            <div className="container-wrapper grid gap-6 py-8 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    {directions && <div className="relative z-0 h-80 overflow-hidden rounded-xl border"><AgencyMap agency={agency} className="rounded-none" /></div>}
                    {agency.description && <p className="whitespace-pre-line text-muted-foreground">{agency.description}</p>}
                    {!!agency.contacts?.length && (
                        <Block icon={Phone} title={t('tabContact')}><OrgContactListPublic contacts={agency.contacts} onTrack={track} /></Block>
                    )}
                </div>
                <div className="space-y-6">
                    <Block icon={MapPin} title={t('location')}>
                        <dl className="space-y-3 text-sm">
                            {place.map(([label, value]) => (
                                <div key={label}>
                                    <dt className="text-muted-foreground">{label}</dt>
                                    <dd className="font-medium">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        {directions && (
                            <a href={directions} target="_blank" rel="noopener noreferrer" onClick={() => track('directions')} className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}>
                                <Navigation className="mr-2 h-4 w-4" aria-hidden /> {t('directions')}
                            </a>
                        )}
                    </Block>
                    <Block icon={Clock} title={t('openingHours')}><OpeningHoursTable hours={agency.openingHours} /></Block>
                </div>
            </div>
        </div>
    );
}
