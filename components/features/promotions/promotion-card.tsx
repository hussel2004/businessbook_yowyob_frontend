'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { Calendar, Gift, Tag } from 'lucide-react';

import type { Promotion } from '@/lib/api/public';
import { getAssetUrl } from '@/lib/api/endpoints';
import { useFormat } from '@/lib/hooks/use-format';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils/cn';

/** Ce que la promotion offre et jusqu'à quand, dans la langue du visiteur. */
export function usePromotionTexts() {
    const t = useTranslations('home.promotions');
    const f = useFormat();
    const locale = useLocale();
    return {
        offer: ({ discountType, discountValue }: Pick<Promotion, 'discountType' | 'discountValue'>) => {
            if (discountType === 'percentage' && discountValue) return `−${f.number(discountValue)} %`;
            if (discountType === 'fixed_amount' && discountValue) return `−${f.money(discountValue)}`;
            if (discountType === 'buy_x_get_y') return t('bogo');
            return t('specialOffer');
        },
        until: (endDate: string) => t('until', {
            date: new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long' }).format(new Date(endDate)),
        }),
        /** Jours restants, seulement la dernière semaine */
        lastDays: (endDate: string) => {
            const days = Math.ceil((new Date(endDate).getTime() - Date.now()) / 86_400_000);
            return days > 0 && days <= 7 ? t('daysLeft', { count: days }) : null;
        },
    };
}

export function PromotionCard({ promo, className }: { promo: Promotion; className?: string }) {
    const { offer, until, lastDays } = usePromotionTexts();
    const last = lastDays(promo.endDate);

    return (
        <Link
            href={`/business/${promo.organizationSlug}`}
            className={cn('group overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-soft', className)}
        >
            <div className="relative h-44 bg-gradient-to-br from-primary/20 to-secondary/20">
                {promo.imageUrl ? (
                    <Image
                        src={getAssetUrl(promo.imageUrl) || ''}
                        alt=""
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                ) : (
                    <Gift className="absolute inset-0 m-auto h-16 w-16 text-primary/30" aria-hidden />
                )}
                <Badge className="absolute left-4 top-4 px-3 py-1 text-sm">{offer(promo)}</Badge>
                {last && <Badge variant="destructive" className="absolute right-4 top-4">{last}</Badge>}
            </div>
            <div className="p-4">
                <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                    {promo.organizationLogo && (
                        <Image src={getAssetUrl(promo.organizationLogo) || ''} alt="" width={24} height={24} className="h-6 w-6 rounded object-cover" />
                    )}
                    {promo.organizationName}
                </div>
                <h3 className="mb-2 line-clamp-2 font-semibold group-hover:text-primary">{promo.title}</h3>
                {promo.description && <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">{promo.description}</p>}
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" aria-hidden /> {until(promo.endDate)}</span>
                    {promo.promoCode && (
                        <span className="flex items-center gap-1 rounded bg-muted px-2 py-0.5 font-mono"><Tag className="h-3 w-3" aria-hidden /> {promo.promoCode}</span>
                    )}
                </div>
            </div>
        </Link>
    );
}

export function PromotionSkeleton({ className }: { className?: string }) {
    return (
        <div className={cn('overflow-hidden rounded-xl border bg-card', className)}>
            <Skeleton className="h-44 w-full rounded-none" />
            <div className="space-y-3 p-4">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
            </div>
        </div>
    );
}
