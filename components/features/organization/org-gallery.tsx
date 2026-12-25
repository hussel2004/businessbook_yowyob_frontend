'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { MediaItem } from '@/lib/api/public';
import { getAssetUrl } from '@/lib/api/endpoints';

const SHOWN = 8;

export function OrgGallery({ media, organizationName }: { media: MediaItem[]; organizationName: string }) {
    const t = useTranslations('business');
    const [selected, setSelected] = useState<number | null>(null);
    const images = media.filter((m) => m.fileType?.toLowerCase() === 'image');
    const count = images.length;
    const step = (by: number) => setSelected((i) => (i === null ? null : (i + by + count) % count));

    useEffect(() => {
        if (selected === null) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setSelected(null);
            if (e.key === 'ArrowRight') setSelected((i) => (i === null ? null : (i + 1) % count));
            if (e.key === 'ArrowLeft') setSelected((i) => (i === null ? null : (i - 1 + count) % count));
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [selected, count]);

    if (count === 0) return <p className="py-12 text-center text-muted-foreground">{t('noPhotos')}</p>;
    const describe = (image: MediaItem, i: number) => image.altText || image.caption || t('photoOf', { name: organizationName, number: i + 1 });
    const current = selected === null ? undefined : images[selected];
    const control = 'rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

    return (
        <section className="space-y-4">
            <h3 className="text-lg font-semibold">{t('photos')}</h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {images.slice(0, SHOWN).map((image, i) => (
                    <button
                        key={image.id}
                        type="button"
                        onClick={() => setSelected(i)}
                        className="group relative aspect-square overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                        <Image
                            src={getAssetUrl(image.thumbnailUrl || image.fileUrl) || ''}
                            alt={describe(image, i)}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        {i === SHOWN - 1 && count > SHOWN && (
                            <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-lg font-semibold text-white">+{count - SHOWN}</span>
                        )}
                    </button>
                ))}
            </div>

            {current && selected !== null && (
                <div role="dialog" aria-modal="true" aria-label={describe(current, selected)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/95">
                    <button type="button" autoFocus onClick={() => setSelected(null)} aria-label={t('closePhoto')} className={`${control} absolute right-4 top-4 z-10`}>
                        <X className="h-6 w-6" />
                    </button>
                    {count > 1 && (
                        <>
                            <button type="button" onClick={() => step(-1)} aria-label={t('previousPhoto')} className={`${control} absolute left-4 z-10`}><ChevronLeft className="h-6 w-6" /></button>
                            <button type="button" onClick={() => step(1)} aria-label={t('nextPhoto')} className={`${control} absolute right-4 z-10`}><ChevronRight className="h-6 w-6" /></button>
                        </>
                    )}
                    <figure className="mx-4 max-w-4xl">
                        <Image src={getAssetUrl(current.fileUrl) || ''} alt={describe(current, selected)} width={1200} height={800} className="mx-auto max-h-[80vh] w-auto object-contain" />
                        {current.caption && <figcaption className="mt-4 text-center text-white">{current.caption}</figcaption>}
                    </figure>
                    <p className="absolute bottom-4 text-sm text-white/70">{selected + 1} / {count}</p>
                </div>
            )}
        </section>
    );
}
