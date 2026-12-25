'use client';

import { useEffect, useRef, useState } from 'react';
import { notFound } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';

import { AdSlot } from '@/components/features/ads/ad-slot';
import { OrderFlowProvider, OrderOnlinePanel, useOrderFlow } from '@/components/features/orders/order-flow';
import {
    OrgAgencies,
    OrgApplications,
    OrgAwards,
    OrgBusinessInfo,
    OrgContactForm,
    OrgGallery,
    OrgHeader,
    OrgLegalInfo,
    OrgPosts,
    OrgPromotions,
    OrgReviews,
    OrgServices,
    OrgSocialLinks,
} from '@/components/features/organization';
import { OrgContactListPublic } from '@/components/features/organization/org-contact-list-public';
import { OrgSuggestionForm } from '@/components/features/organization/org-suggestion-form';
import { SimilarOrganizations } from '@/components/features/organizations/similar-organizations';
import { AuthPromptModal } from '@/components/ui/auth-prompt-modal';
import { Modal } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ApiException, errorMessage } from '@/lib/api/client';
import {
    addFavorite,
    checkFavorite,
    getOrganizationAgencies,
    getOrganizationAwards,
    getOrganizationBySlug,
    getOrganizationContacts,
    getOrganizationGallery,
    getOrganizationPosts,
    getOrganizationPromotions,
    getOrganizationRatingSummary,
    getOrganizationReviews,
    getOrganizationServices,
    getSimilarOrganizations,
    removeFavorite,
    type OrganizationDetail,
    type Service,
} from '@/lib/api/public';
import { useAuthStore } from '@/lib/auth/auth-store';
import { useAuthPrompt } from '@/lib/hooks/use-auth-prompt';
import { useTrack } from '@/lib/hooks/use-track';

const TABS = ['services', 'about', 'gallery', 'posts', 'promotions', 'reviews', 'contact'] as const;
type Tab = (typeof TABS)[number];

function isTab(value: string): value is Tab {
    return (TABS as readonly string[]).includes(value);
}

export default function BusinessPage({ params }: { params: { slug: string } }) {
    const { data: org, error } = useQuery({
        queryKey: ['organization', params.slug],
        queryFn: () => getOrganizationBySlug(params.slug),
        retry: (count, e) => !(e instanceof ApiException && e.status === 404) && count < 2,
    });
    const { data: services = [], isFetched } = useQuery({
        queryKey: ['organization', params.slug, 'services'],
        queryFn: () => getOrganizationServices(org!.id),
        enabled: !!org,
    });

    if (error instanceof ApiException && error.status === 404) notFound();
    if (error) return <LoadError error={error} />;
    if (!org || !isFetched) return <PageSkeleton />;

    return (
        <OrderFlowProvider organization={org} services={services}>
            <BusinessContent org={org} services={services} slug={params.slug} />
        </OrderFlowProvider>
    );
}

function BusinessContent({ org, services, slug }: { org: OrganizationDetail; services: Service[]; slug: string }) {
    const t = useTranslations('business');
    const queryClient = useQueryClient();
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const { showPrompt, promptAction, closePrompt, requireAuth } = useAuthPrompt();
    const track = useTrack(org.id);
    const { activity } = useOrderFlow();
    const [dialog, setDialog] = useState<'message' | 'suggestion' | null>(null);
    const [chosenTab, setChosenTab] = useState<Tab | null>(null);
    const tabsRef = useRef<HTMLDivElement>(null);

    const section = <T,>(name: string, load: (id: string) => Promise<T>) => ({
        queryKey: ['organization', slug, name],
        queryFn: () => load(org.id),
    });
    const { data: agencies = [] } = useQuery(section('agencies', getOrganizationAgencies));
    const { data: gallery = [] } = useQuery(section('gallery', getOrganizationGallery));
    const { data: posts } = useQuery(section('posts', (id) => getOrganizationPosts(id)));
    const { data: promotions } = useQuery(section('promotions', (id) => getOrganizationPromotions(id)));
    const { data: reviews } = useQuery(section('reviews', (id) => getOrganizationReviews(id, 0, 20)));
    const { data: ratingSummary } = useQuery(section('rating-summary', getOrganizationRatingSummary));
    const { data: similar = [] } = useQuery(section('similar', (id) => getSimilarOrganizations(id)));
    const { data: awards = [] } = useQuery(section('awards', getOrganizationAwards));
    const { data: contacts = [] } = useQuery(section('contacts', getOrganizationContacts));

    const favoriteKey = ['favorite', org.id];
    const { data: favorite } = useQuery({
        queryKey: favoriteKey,
        queryFn: () => checkFavorite(org.id),
        enabled: isAuthenticated,
    });
    const isFavorite = isAuthenticated && !!favorite?.isFavorite;
    const toggleFavorite = useMutation({
        mutationFn: async () => {
            if (isFavorite) await removeFavorite(org.id);
            // 409 : déjà en favori depuis un autre onglet, le résultat voulu est atteint
            else await addFavorite(org.id).catch((e) => { if (!(e instanceof ApiException && e.status === 409)) throw e; });
            return !isFavorite;
        },
        onSuccess: (now) => {
            queryClient.setQueryData(favoriteKey, { isFavorite: now });
            queryClient.invalidateQueries({ queryKey: ['my-favorites'] });
            toast.success(t(now ? 'addedToFavorites' : 'removedFromFavorites'));
        },
        onError: (e) => toast.error(errorMessage(e, t('favoriteError'))),
    });

    // Une adresse comme …#reviews ouvre directement l'onglet
    useEffect(() => {
        const wanted = window.location.hash.slice(1);
        if (isTab(wanted)) setChosenTab(wanted);
    }, []);

    // Ce qu'on peut commander passe en premier ; sinon la présentation
    const sells = activity?.status === 'ACTIVE' && Object.keys(activity.services).length > 0;
    const tab = chosenTab ?? (sells ? 'services' : 'about');
    const showServices = () => {
        setChosenTab('services');
        tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const share = async () => {
        track('share');
        if (navigator.share) {
            await navigator.share({ title: org.longName, text: org.tagline, url: window.location.href }).catch(() => undefined);
        } else {
            await navigator.clipboard.writeText(window.location.href);
            toast.success(t('linkCopied'));
        }
    };

    const count = (n: number | undefined) => (n ? ` (${n})` : '');
    const headquarters = agencies.find((a) => a.isHeadquarters)?.address;

    return (
        <div>
            <OrgHeader
                org={{ ...org, contacts }}
                onShare={share}
                onFavorite={() => requireAuth(t('toAddFavorite'), () => toggleFavorite.mutate())}
                onMessage={() => requireAuth(t('toSendMessage'), () => setDialog('message'))}
                onSuggestion={() => setDialog('suggestion')}
                onTrack={track}
                isFavorite={isFavorite}
            />

            <div className="container-wrapper space-y-6 pb-12">
                <OrgSocialLinks contacts={contacts} onTrack={track} />
                <OrderOnlinePanel onBrowseServices={showServices} />
                <AdSlot slot="ORG_DETAIL_SIDEBAR" />

                <div ref={tabsRef} className="scroll-mt-20">
                    <Tabs value={tab} onValueChange={(v) => isTab(v) && setChosenTab(v)} className="space-y-6">
                        <TabsList className="w-full justify-start overflow-x-auto">
                            <TabsTrigger value="services">{t('tabServices')}{count(services.length)}</TabsTrigger>
                            <TabsTrigger value="about">{t('tabAbout')}</TabsTrigger>
                            <TabsTrigger value="gallery">{t('tabGallery')}{count(gallery.length)}</TabsTrigger>
                            <TabsTrigger value="posts">{t('tabPosts')}{count(posts?.totalElements)}</TabsTrigger>
                            <TabsTrigger value="promotions">{t('tabPromotions')}{count(promotions?.totalElements)}</TabsTrigger>
                            <TabsTrigger value="reviews">{t('tabReviews', { count: org.reviewCount ?? 0 })}</TabsTrigger>
                            <TabsTrigger value="contact">{t('tabContact')}</TabsTrigger>
                        </TabsList>

                        <TabsContent value="services"><OrgServices services={services} /></TabsContent>

                        <TabsContent value="about" className="space-y-8">
                            {org.description && (
                                <section className="max-w-3xl">
                                    <h3 className="mb-3 text-lg font-semibold">{t('description')}</h3>
                                    <p className="whitespace-pre-line text-muted-foreground">{org.description}</p>
                                </section>
                            )}
                            <OrgAgencies agencies={agencies} onTrack={track} />
                            <OrgApplications organizationId={org.id} />
                            <OrgAwards awards={awards} />
                            <OrgLegalInfo
                                organization={org}
                                headquartersAddress={headquarters && {
                                    city: headquarters.city,
                                    neighborhood: headquarters.neighborhood,
                                    addressLine1: headquarters.streetLine1,
                                }}
                            />
                            <OrgBusinessInfo organization={org} />
                        </TabsContent>

                        <TabsContent value="gallery"><OrgGallery media={gallery} organizationName={org.longName} /></TabsContent>
                        <TabsContent value="posts"><OrgPosts posts={posts?.content ?? []} /></TabsContent>
                        <TabsContent value="promotions"><OrgPromotions promotions={promotions?.content ?? []} /></TabsContent>
                        <TabsContent value="reviews">
                            <OrgReviews reviews={reviews?.content ?? []} summary={ratingSummary} organizationId={org.id} ownerId={org.ownerId} />
                        </TabsContent>
                        <TabsContent value="contact"><OrgContactListPublic contacts={contacts} onTrack={track} /></TabsContent>
                    </Tabs>
                </div>

                {similar.length > 0 && <SimilarOrganizations organizations={similar} />}
            </div>

            <Modal open={dialog !== null} onOpenChange={() => setDialog(null)}>
                {dialog === 'message'
                    ? <OrgContactForm organizationId={org.id} organizationName={org.longName} onClose={() => setDialog(null)} />
                    : <OrgSuggestionForm organizationId={org.id} onClose={() => setDialog(null)} />}
            </Modal>
            <AuthPromptModal isOpen={showPrompt} onClose={closePrompt} action={promptAction} />
        </div>
    );
}

function LoadError({ error }: { error: unknown }) {
    const t = useTranslations('common');
    return <p role="alert" className="container-wrapper py-24 text-center text-muted-foreground">{errorMessage(error, t('loadError'))}</p>;
}

function PageSkeleton() {
    return (
        <div aria-hidden>
            <div className="h-48 bg-muted md:h-64" />
            <div className="container-wrapper flex gap-6 py-8">
                <Skeleton className="-mt-16 h-32 w-32 rounded-xl" />
                <div className="flex-1 space-y-3">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-5 w-32" />
                </div>
            </div>
        </div>
    );
}
