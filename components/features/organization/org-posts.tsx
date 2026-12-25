'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Eye, Heart } from 'lucide-react';
import type { Post } from '@/lib/api/public';
import { getAssetUrl } from '@/lib/api/endpoints';
import { useFormat } from '@/lib/hooks/use-format';

export function OrgPosts({ posts }: { posts: Post[] }) {
    const t = useTranslations('posts');
    const f = useFormat();
    if (posts.length === 0) return <p className="py-12 text-center text-muted-foreground">{t('none')}</p>;

    return (
        <div className="grid gap-6 md:grid-cols-2">
            {posts.map((post) => (
                <Link key={post.id} href={`/posts/${post.slug}`} className="group overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-soft">
                    {post.coverImageUrl && (
                        <div className="relative aspect-video overflow-hidden bg-muted">
                            <Image src={getAssetUrl(post.coverImageUrl) || ''} alt="" fill className="object-cover transition-transform group-hover:scale-105" />
                        </div>
                    )}
                    <div className="space-y-2 p-4">
                        <p className="text-xs text-muted-foreground">{f.ago(post.publishedAt ?? post.createdAt)}</p>
                        <h3 className="line-clamp-2 text-lg font-semibold group-hover:text-primary">{post.title}</h3>
                        <p className="line-clamp-3 text-sm text-muted-foreground">{post.excerpt || post.content}</p>
                        <p className="flex items-center gap-4 pt-2 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1" title={t('views')}><Eye className="h-4 w-4" aria-hidden /> {post.viewsCount ?? 0}</span>
                            <span className="flex items-center gap-1" title={t('likes')}><Heart className="h-4 w-4" aria-hidden /> {post.likesCount ?? 0}</span>
                            <span className="ml-auto font-medium text-primary">{t('read')}</span>
                        </p>
                    </div>
                </Link>
            ))}
        </div>
    );
}
