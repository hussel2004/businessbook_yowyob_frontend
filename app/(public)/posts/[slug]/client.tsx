'use client';

import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { ArrowLeft, Eye, Heart } from 'lucide-react';

import { AuthPromptModal } from '@/components/ui/auth-prompt-modal';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiException, errorMessage } from '@/lib/api/client';
import { getAssetUrl } from '@/lib/api/endpoints';
import { getOrganizationById, getPostBySlug, setPostLiked } from '@/lib/api/public';
import { useAuthPrompt } from '@/lib/hooks/use-auth-prompt';
import { useFormat } from '@/lib/hooks/use-format';
import { useView } from '@/lib/hooks/use-track';
import { cn } from '@/lib/utils/cn';

/** Un article publié par une entreprise. */
export default function PostPageClient({ slug }: { slug: string }) {
    const t = useTranslations('posts');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const queryClient = useQueryClient();
    const { showPrompt, promptAction, closePrompt, requireAuth } = useAuthPrompt();

    const { data: post, error } = useQuery({
        queryKey: ['post', slug],
        queryFn: () => getPostBySlug(slug),
        retry: (count, e) => !(e instanceof ApiException && e.status === 404) && count < 2,
    });
    const isPublished = post?.status === 'published';
    useView('post', isPublished ? post.id : undefined);
    const { data: organization } = useQuery({
        queryKey: ['organization', post?.organizationId],
        queryFn: () => getOrganizationById(post!.organizationId),
        enabled: !!post,
    });
    const like = useMutation({
        mutationFn: () => setPostLiked(post!.id, !post!.hasLiked),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['post', slug] }),
        onError: (e) => toast.error(errorMessage(e, tCommon('error'))),
    });

    if (error instanceof ApiException && error.status === 404) notFound();
    if (error) return <p role="alert" className="container-wrapper py-24 text-center text-muted-foreground">{errorMessage(error, tCommon('loadError'))}</p>;
    if (!post) {
        return (
            <div className="container-wrapper max-w-3xl space-y-4 py-12">
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }

    return (
        <article className="container-wrapper max-w-3xl space-y-6 py-10">
            {organization && (
                <Link href={`/business/${organization.slug}`} className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
                    <ArrowLeft className="h-4 w-4" aria-hidden /> {organization.longName}
                </Link>
            )}
            {!isPublished && <p className="rounded-xl border bg-muted/50 p-4 text-sm">{t('notPublic')}</p>}
            <header className="space-y-2">
                <h1 className="text-3xl font-bold leading-tight">{post.title}</h1>
                <p className="text-sm text-muted-foreground">{f.moment(post.publishedAt ?? post.createdAt)}</p>
            </header>
            {post.coverImageUrl && (
                <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
                    <Image src={getAssetUrl(post.coverImageUrl) || ''} alt="" fill className="object-cover" priority />
                </div>
            )}
            <div className="whitespace-pre-line leading-relaxed">{post.content}</div>
            <footer className="flex items-center gap-4 border-t pt-4 text-sm text-muted-foreground">
                <Button
                    variant="outline"
                    size="sm"
                    aria-pressed={!!post.hasLiked}
                    disabled={like.isPending}
                    onClick={() => requireAuth(t('toLike'), () => like.mutate())}
                >
                    <Heart className={cn('mr-2 h-4 w-4', post.hasLiked && 'fill-current text-error')} aria-hidden /> {t('like', { count: post.likesCount ?? 0 })}
                </Button>
                <span className="flex items-center gap-1"><Eye className="h-4 w-4" aria-hidden /> {t('viewCount', { count: post.viewsCount ?? 0 })}</span>
            </footer>
            <AuthPromptModal isOpen={showPrompt} onClose={closePrompt} action={promptAction} />
        </article>
    );
}
