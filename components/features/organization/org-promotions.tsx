'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Calendar, Check, Copy, Tag } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { usePromotionTexts } from '@/components/features/promotions/promotion-card';
import type { Promotion } from '@/lib/api/public';
import { getAssetUrl } from '@/lib/api/endpoints';

function PromotionRow({ promo }: { promo: Promotion }) {
    const t = useTranslations('business');
    const { offer, until, lastDays } = usePromotionTexts();
    const [copied, setCopied] = useState(false);

    const copy = async (code: string) => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <article className="flex flex-col gap-4 rounded-xl border bg-card p-4 md:flex-row">
            <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-lg bg-primary/5 md:h-auto md:w-48">
                {promo.imageUrl
                    ? <Image src={getAssetUrl(promo.imageUrl) || ''} alt="" fill className="object-cover" />
                    : <Tag className="absolute inset-0 m-auto h-8 w-8 text-primary/40" aria-hidden />}
                <Badge className="absolute left-2 top-2">{offer(promo)}</Badge>
            </div>
            <div className="min-w-0 flex-1 space-y-2">
                <h3 className="text-lg font-semibold">{promo.title}</h3>
                {promo.description && <p className="text-sm text-muted-foreground">{promo.description}</p>}
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" aria-hidden /> {until(promo.endDate)}
                    {lastDays(promo.endDate) && <span className="font-medium text-foreground">({lastDays(promo.endDate)})</span>}
                </p>
                {promo.termsConditions && <p className="text-xs text-muted-foreground">{promo.termsConditions}</p>}
                {promo.promoCode && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
                        <button
                            type="button"
                            onClick={() => copy(promo.promoCode!)}
                            className="flex items-center gap-2 rounded-lg border border-dashed bg-muted/50 px-3 py-1.5 font-mono font-semibold hover:border-primary"
                            title={t('copyCode')}
                        >
                            {promo.promoCode}
                            {copied ? <Check className="h-4 w-4 text-success" aria-hidden /> : <Copy className="h-4 w-4 text-muted-foreground" aria-hidden />}
                        </button>
                        <span className="text-muted-foreground" aria-live="polite">{t(copied ? 'codeCopied' : 'codeHint')}</span>
                    </div>
                )}
            </div>
        </article>
    );
}

export function OrgPromotions({ promotions }: { promotions: Promotion[] }) {
    const t = useTranslations('business');
    if (promotions.length === 0) return <p className="py-12 text-center text-muted-foreground">{t('noPromotions')}</p>;
    return <div className="grid gap-4">{promotions.map((promo) => <PromotionRow key={promo.id} promo={promo} />)}</div>;
}
