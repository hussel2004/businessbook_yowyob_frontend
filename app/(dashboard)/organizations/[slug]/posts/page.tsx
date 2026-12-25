'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ExternalLink, Newspaper, Pencil, Plus, Trash2 } from 'lucide-react';

import { PostForm } from '@/components/features/posts/post-form';
import { PageTitle } from '@/components/layout/page-title';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FilterBar } from '@/components/ui/filter-bar';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { getAssetUrl } from '@/lib/api/endpoints';
import { archivePost, deletePost, getManagedPosts, publishPost } from '@/lib/api/organization';
import type { Post } from '@/lib/api/public';
import { useAction } from '@/lib/hooks/use-action';
import { useFormat } from '@/lib/hooks/use-format';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';

const FILTERS = ['all', 'draft', 'published', 'archived'] as const;
type Filter = (typeof FILTERS)[number];

/** Articles de l'entreprise : écrits en brouillon, publiés quand ils sont prêts. */
export default function PostsPage() {
    const t = useTranslations('posts');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const organization = useCurrentOrganization().organization!;
    const [filter, setFilter] = useState<Filter>('all');
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<Post | 'new' | null>(null);
    const [deleting, setDeleting] = useState<Post | null>(null);

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['organization-posts', organization.id, filter, page],
        queryFn: () => getManagedPosts(organization.id, { status: filter === 'all' ? undefined : filter, page: page - 1, size: 10 }),
    });
    const refresh = [['organization-posts', organization.id], ['organization'], ['post']];
    const publish = useAction((article: Post) => publishPost(article.id), { refresh, done: t('done.published') });
    const archive = useAction((article: Post) => archivePost(article.id), { refresh, done: t('done.archived') });
    const remove = useAction((article: Post) => deletePost(article.id), {
        refresh, done: t('done.deleted'), onDone: () => { setDeleting(null); setPage(1); },
    });
    const posts = data?.content ?? [];
    const write = { label: t('write'), onClick: () => setEditing('new') };

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('manageTitle')}
                description={t('manageText')}
                action={<Button onClick={write.onClick}><Plus className="mr-2 h-4 w-4" aria-hidden /> {write.label}</Button>}
            />
            <FilterBar
                label={t('manageTitle')}
                value={filter}
                onChange={(value) => { setFilter(value); setPage(1); }}
                options={FILTERS.map((value) => ({ value, label: t(`filter.${value}`) }))}
            />

            {isLoading ? <Skeleton className="h-48 rounded-xl" />
                : error ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                    : posts.length === 0 ? (filter === 'all'
                        ? <EmptyState icon={Newspaper} title={t('noneYet')} description={t('noneYetText')} action={write} />
                        : <EmptyState icon={Newspaper} title={t('noneHere')} />
                    ) : (
                        <ul className="space-y-3">
                            {posts.map((article) => (
                                <li key={article.id} className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
                                    {article.coverImageUrl && (
                                        <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-muted">
                                            <Image src={getAssetUrl(article.coverImageUrl) || ''} alt="" fill className="object-cover" />
                                        </span>
                                    )}
                                    <div className="min-w-0 flex-1 basis-56">
                                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                                            {article.title}
                                            <Badge variant={article.status === 'published' ? 'success' : 'outline'}>{t(`status.${article.status}`)}</Badge>
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            {article.status === 'draft'
                                                ? t('writtenOn', { date: f.date(article.createdAt) })
                                                : [
                                                    t('publishedOn', { date: f.date(article.publishedAt ?? article.createdAt) }),
                                                    t('viewCount', { count: article.viewsCount ?? 0 }),
                                                    t('likeCount', { count: article.likesCount ?? 0 }),
                                                ].join(' · ')}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1">
                                        {article.status === 'published'
                                            ? <Button variant="outline" size="sm" disabled={archive.isPending} onClick={() => archive.mutate(article)}>{t('archive')}</Button>
                                            : <Button size="sm" disabled={publish.isPending} onClick={() => publish.mutate(article)}>{t('publish')}</Button>}
                                        <Link href={`/posts/${article.slug}`} className={buttonVariants({ variant: 'ghost', size: 'icon' })} aria-label={t('open', { title: article.title })}><ExternalLink className="h-4 w-4" /></Link>
                                        <Button variant="ghost" size="icon" onClick={() => setEditing(article)} aria-label={t('edit', { title: article.title })}><Pencil className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" onClick={() => setDeleting(article)} aria-label={t('delete', { title: article.title })}><Trash2 className="h-4 w-4" /></Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
            {!!data && data.totalPages > 1 && <Pagination currentPage={page} totalPages={data.totalPages} onPageChange={setPage} />}

            {editing && <PostForm organizationId={organization.id} article={editing === 'new' ? undefined : editing} refresh={refresh} onClose={() => setEditing(null)} />}
            {deleting && (
                <ConfirmDialog
                    title={t('deleteTitle', { title: deleting.title })}
                    text={t('deleteText')}
                    confirmLabel={tCommon('delete')}
                    isLoading={remove.isPending}
                    onConfirm={() => remove.mutate(deleting)}
                    onClose={() => setDeleting(null)}
                />
            )}
        </div>
    );
}
