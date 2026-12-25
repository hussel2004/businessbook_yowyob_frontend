'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { countAdClick, getAdForSlot, type PublicAd } from '@/lib/api/ads';
import type { AdPlacementCode } from '@/lib/api/billing';
import { getAssetUrl } from '@/lib/api/endpoints';
import { cn } from '@/lib/utils/cn';
import { safeExternalUrl } from '@/lib/utils/links';

/** La publicité de cet emplacement, la même tant que la page reste ouverte. */
export function useAd(slot: AdPlacementCode, enabled = true) {
    return useQuery({ queryKey: ['ad', slot], queryFn: () => getAdForSlot(slot), enabled, staleTime: Infinity, retry: false }).data;
}

/** Une publicité, toujours annoncée comme telle. */
export function AdCard({ ad, onOpen, className }: { ad: PublicAd; onOpen?: () => void; className?: string }) {
    const t = useTranslations('ads');
    // Une page du site s'ouvre sur place, le reste dans un nouvel onglet
    const inside = /^\/(?!\/)/.test(ad.targetUrl);
    const open = () => {
        countAdClick(ad.id).catch(() => undefined);
        onOpen?.();
    };
    const style = cn('group flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-soft sm:flex-row', className);
    const content = (
        <>
            {ad.imageUrl && (
                <span className="relative block aspect-video shrink-0 bg-muted sm:w-64">
                    <Image src={getAssetUrl(ad.imageUrl) ?? ''} alt="" fill className="object-cover" />
                </span>
            )}
            <span className="flex min-w-0 flex-col justify-center gap-1 p-5">
                <span className="text-xs text-muted-foreground">{t('sponsored')}</span>
                <span className="text-lg font-semibold group-hover:text-primary">{ad.title}</span>
                {ad.description && <span className="line-clamp-3 text-sm text-muted-foreground">{ad.description}</span>}
            </span>
        </>
    );
    return inside
        ? <Link href={ad.targetUrl} onClick={open} className={style}>{content}</Link>
        : <a href={safeExternalUrl(ad.targetUrl)} onClick={open} target="_blank" rel="sponsored noopener noreferrer" className={style}>{content}</a>;
}

/** Emplacement vendu aux entreprises. Rien ne s'affiche tant qu'il est libre. */
export function AdSlot({ slot, className }: { slot: AdPlacementCode; className?: string }) {
    const ad = useAd(slot);
    return ad ? <aside className={className}><AdCard ad={ad} /></aside> : null;
}
