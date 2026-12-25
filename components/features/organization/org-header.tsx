'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowLeft, BadgeCheck, Globe, Heart, Lightbulb, Mail, MapPin, MessageCircle, Phone, Share2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StarRating } from '@/components/ui/star-rating';
import type { OrganizationDetail } from '@/lib/api/public';
import type { ClickType } from '@/lib/api/analytics';
import { getAssetUrl } from '@/lib/api/endpoints';
import { useFormat } from '@/lib/hooks/use-format';
import { contactUrl } from '@/lib/utils/contacts';
import { safeExternalUrl } from '@/lib/utils/links';
import { cn } from '@/lib/utils/cn';

interface OrgHeaderProps {
    org: OrganizationDetail;
    onShare?: () => void;
    onFavorite?: () => void;
    onMessage?: () => void;
    onSuggestion?: () => void;
    onTrack?: (type: ClickType) => void;
    isFavorite?: boolean;
}

export function OrgHeader({ org, onShare, onFavorite, onMessage, onSuggestion, onTrack, isFavorite }: OrgHeaderProps) {
    const t = useTranslations('business');
    const f = useFormat();
    const contact = (type: string) => {
        const some = org.contacts?.filter((c) => c.contactType === type) ?? [];
        return (some.find((c) => c.isPrimary) ?? some[0])?.value;
    };
    const phone = contact('phone'), email = contact('email'), website = safeExternalUrl(org.websiteUrl);
    const linkClass = 'flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary';

    return (
        <div className="relative">
            <div className="relative h-48 overflow-hidden bg-gradient-to-br from-primary/30 via-primary/10 to-secondary/30 md:h-64">
                {org.coverImageUrl && (
                    <Image src={getAssetUrl(org.coverImageUrl) || ''} alt="" fill className="object-cover" priority />
                )}
            </div>

            <Link
                href="/search"
                aria-label={t('backToSearch')}
                className="absolute left-4 top-4 rounded-full bg-background/80 p-2 backdrop-blur-sm transition-colors hover:bg-background"
            >
                <ArrowLeft className="h-5 w-5" />
            </Link>

            <div className="container-wrapper relative pb-6">
                <div className="flex flex-col gap-x-6 gap-y-4 md:flex-row">
                    <div className="-mt-12 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border-4 border-background bg-card shadow-soft md:h-32 md:w-32">
                        {org.logoUrl ? (
                            <Image
                                src={getAssetUrl(org.logoUrl) || ''}
                                alt={t('logoOf', { name: org.longName })}
                                width={128}
                                height={128}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <span className="text-4xl font-bold text-primary" aria-hidden>{org.longName?.charAt(0)}</span>
                        )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-4 md:pt-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="space-y-2">
                                <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold md:text-3xl">
                                    {org.longName}
                                    {org.isVerified && (
                                        <span title={t('verified')}>
                                            <BadgeCheck className="h-6 w-6 text-primary" aria-hidden />
                                            <span className="sr-only">{t('verified')}</span>
                                        </span>
                                    )}
                                </h1>
                                {org.tagline && <p className="text-lg text-muted-foreground">{org.tagline}</p>}
                                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                                    {org.categoryName && <Badge variant="outline">{org.categoryName}</Badge>}
                                    {org.city && <span className="flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden /> {org.city}</span>}
                                    {org.yearFounded && <span>{t('since', { year: org.yearFounded })}</span>}
                                </div>
                                {org.reviewCount > 0 ? (
                                    <div className="flex items-center gap-2 text-sm">
                                        <StarRating rating={org.averageRating ?? 0} />
                                        <span className="font-semibold">{f.rating(org.averageRating ?? 0)}</span>
                                        <span className="text-muted-foreground">({t('reviewCount', { count: org.reviewCount })})</span>
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">{t('noReviewYet')}</p>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <Button variant="outline" size="sm" onClick={onShare}>
                                    <Share2 className="mr-2 h-4 w-4" aria-hidden /> {t('share')}
                                </Button>
                                <Button variant="outline" size="sm" onClick={onFavorite} aria-pressed={!!isFavorite}>
                                    <Heart className={cn('mr-2 h-4 w-4', isFavorite && 'fill-current text-error')} aria-hidden />
                                    {t(isFavorite ? 'inFavorites' : 'addFavorite')}
                                </Button>
                                <Button variant="outline" size="sm" onClick={onSuggestion}>
                                    <Lightbulb className="mr-2 h-4 w-4" aria-hidden /> {t('suggest')}
                                </Button>
                                <Button variant="outline" size="sm" onClick={onMessage}>
                                    <MessageCircle className="mr-2 h-4 w-4" aria-hidden /> {t('sendMessage')}
                                </Button>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                            {phone && (
                                <a href={contactUrl('phone', phone)} onClick={() => onTrack?.('phone')} className={linkClass}>
                                    <Phone className="h-4 w-4" aria-hidden /> {phone}
                                </a>
                            )}
                            {email && (
                                <a href={`mailto:${email}`} onClick={() => onTrack?.('email')} className={linkClass}>
                                    <Mail className="h-4 w-4" aria-hidden /> {email}
                                </a>
                            )}
                            {website && (
                                <a href={website} target="_blank" rel="noopener noreferrer" onClick={() => onTrack?.('website')} className={linkClass}>
                                    <Globe className="h-4 w-4" aria-hidden /> {t('website')}
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
