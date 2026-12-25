'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';

import { CategoryForm } from '@/components/features/admin/category-form';
import { PageTitle } from '@/components/layout/page-title';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { deleteCategory, getAllCategories } from '@/lib/api/admin';
import { getAssetUrl } from '@/lib/api/endpoints';
import { useAction } from '@/lib/hooks/use-action';
import { cn } from '@/lib/utils/cn';
import { byCategoryTree, matchesText } from '@/lib/utils/categories';
import type { AdminCategory } from '@/types/admin';

/** Catégories proposées aux entreprises et aux visiteurs, sur deux niveaux au plus. */
export default function CategoriesPage() {
    const t = useTranslations('admin.categories');
    const tCommon = useTranslations('common');
    const [text, setText] = useState('');
    const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);
    const [deleting, setDeleting] = useState<AdminCategory | null>(null);
    const { data, error, refetch } = useQuery({ queryKey: ['admin', 'categories'], queryFn: getAllCategories });
    const categories = useMemo(() => byCategoryTree(data ?? []), [data]);
    const visible = categories.filter((category) => matchesText(category.name, text));
    const remove = useAction((category: AdminCategory) => deleteCategory(category.id), {
        refresh: [['admin', 'categories'], ['categories']], done: t('done.deleted'), onDone: () => setDeleting(null),
    });

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('title')}
                description={t('text')}
                action={<Button onClick={() => setEditing('new')}><Plus className="mr-2 h-4 w-4" aria-hidden /> {t('add')}</Button>}
            />
            <div className="relative max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
                <Input type="search" aria-label={t('search')} placeholder={t('search')} value={text} onChange={(e) => setText(e.target.value)} className="pl-9" />
            </div>
            {error && !data ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                : !data ? <Skeleton className="h-96 rounded-xl" />
                    : visible.length === 0 ? <EmptyState icon="search" title={t('none')} />
                        : (
                            <ul className="divide-y rounded-xl border bg-card">
                                {visible.map((category) => (
                                    <li key={category.id} className={cn('flex items-center gap-4 p-3', category.parentId && 'pl-10')}>
                                        <span className="relative h-11 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                                            {category.imageUrl && <Image src={getAssetUrl(category.imageUrl) ?? ''} alt="" fill className="object-cover" />}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="flex flex-wrap items-center gap-2 font-medium">
                                                {category.name}
                                                {category.isActive === false && <Badge variant="outline">{t('hidden')}</Badge>}
                                            </p>
                                            <p className="truncate text-sm text-muted-foreground">
                                                {[t('businessCount', { count: category.organizationCount ?? 0 }), category.description].filter(Boolean).join(' · ')}
                                            </p>
                                        </div>
                                        <Button variant="ghost" size="icon" onClick={() => setEditing(category)} aria-label={t('edit', { name: category.name })}><Pencil className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" onClick={() => setDeleting(category)} aria-label={t('delete', { name: category.name })}><Trash2 className="h-4 w-4" /></Button>
                                    </li>
                                ))}
                            </ul>
                        )}
            {editing && <CategoryForm category={editing === 'new' ? undefined : editing} categories={categories} onClose={() => setEditing(null)} />}
            {deleting && (
                <ConfirmDialog
                    title={t('deleteTitle', { name: deleting.name })}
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
