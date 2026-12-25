'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Store } from 'lucide-react';
import type { Category } from '@/lib/api/public';
import { getAssetUrl } from '@/lib/api/endpoints';

export function CategoryCard({ category }: { category: Category }) {
    const t = useTranslations('categories');
    return (
        <Link href={`/search?category=${category.slug}`} className="group relative flex h-36 flex-col justify-end overflow-hidden rounded-xl border bg-gradient-to-br from-primary/60 to-primary">
            {category.imageUrl
                ? <Image src={getAssetUrl(category.imageUrl) ?? ''} alt="" fill className="object-cover transition-transform duration-300 group-hover:scale-105" />
                : <Store className="absolute inset-0 m-auto h-10 w-10 text-white/50" aria-hidden />}
            <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <span className="relative p-3 text-white">
                <span className="block text-sm font-semibold leading-tight">{category.name}</span>
                <span className="text-xs text-white/85">{t('businessCount', { count: category.organizationCount ?? 0 })}</span>
            </span>
        </Link>
    );
}
