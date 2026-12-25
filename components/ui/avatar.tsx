'use client';

import { useEffect, useState } from 'react';
import { User } from 'lucide-react';

import { cn } from '@/lib/utils/cn';

/** Première et dernière initiales, « Awa Ngo Mballa » donnant « AM ». */
export function initials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    return [words[0], words.length > 1 ? words[words.length - 1] : ''].map((word) => word?.charAt(0) ?? '').join('').toUpperCase();
}

/** Photo d'une personne, ou ses initiales. Son nom figure toujours à côté. */
export function Avatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
    const [broken, setBroken] = useState(false);
    useEffect(() => setBroken(false), [src]);
    return (
        <span aria-hidden className={cn('flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary', className)}>
            {src && !broken
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={src} alt="" className="h-full w-full object-cover" onError={() => setBroken(true)} />
                : initials(name) || <User className="h-1/2 w-1/2" />}
        </span>
    );
}
