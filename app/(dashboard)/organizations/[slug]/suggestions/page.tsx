'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Lightbulb, Mail, Trash2 } from 'lucide-react';

import { PageTitle } from '@/components/layout/page-title';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FilterBar } from '@/components/ui/filter-bar';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { deleteSuggestion, getNewSuggestionsCount, getOrganizationSuggestions, setSuggestionStatus, type Suggestion, type SuggestionStatus } from '@/lib/api/suggestions';
import { useAction } from '@/lib/hooks/use-action';
import { useFormat } from '@/lib/hooks/use-format';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import { usePagedList } from '@/lib/hooks/use-paged-list';
import { cn } from '@/lib/utils/cn';

const FILTERS = ['all', 'new', 'read', 'noted', 'done'] as const;
type Filter = (typeof FILTERS)[number];

/** Idées laissées par les visiteurs, à lire, retenir ou classer. */
export default function SuggestionsPage() {
    const t = useTranslations('suggestions');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const organization = useCurrentOrganization().organization!;
    const [filter, setFilter] = useState<Filter>('all');
    const [deleting, setDeleting] = useState<Suggestion | null>(null);

    const queryKey = ['suggestions', organization.id];
    const { items, isLoading, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = usePagedList(
        [...queryKey, filter],
        (page, size) => getOrganizationSuggestions(organization.id, { status: filter === 'all' ? undefined : filter, page, size }),
    );
    const { data: unread } = useQuery({ queryKey: [...queryKey, 'count'], queryFn: () => getNewSuggestionsCount(organization.id) });
    const classify = useAction(({ id, status }: { id: string; status: Exclude<SuggestionStatus, 'new'> }) => setSuggestionStatus(id, status), {
        refresh: [queryKey], done: t('classified'),
    });
    const remove = useAction((suggestion: Suggestion) => deleteSuggestion(suggestion.id), { refresh: [queryKey], done: t('deleted'), onDone: () => setDeleting(null) });

    return (
        <div className="space-y-6">
            <PageTitle title={t('manageTitle')} description={t('manageText')} />
            <FilterBar
                label={t('manageTitle')}
                value={filter}
                onChange={setFilter}
                options={FILTERS.map((value) => ({ value, label: t(`filter.${value}`), count: value === 'new' ? unread?.count : undefined }))}
            />

            {isLoading ? <Skeleton className="h-48 rounded-xl" />
                : error ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                    : items.length === 0 ? <EmptyState icon={Lightbulb} title={t(filter === 'all' ? 'none' : 'noneHere')} description={filter === 'all' ? t('noneText') : undefined} />
                        : (
                            <ul className="space-y-3">
                                {items.map((suggestion) => (
                                    <li key={suggestion.id} className={cn('space-y-3 rounded-xl border bg-card p-4', suggestion.status === 'new' && 'border-primary/40 bg-primary/5')}>
                                        <div>
                                            <p className="font-semibold">{suggestion.senderName}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {[suggestion.category && t(`category.${suggestion.category}`), f.ago(suggestion.createdAt)].filter(Boolean).join(' · ')}
                                            </p>
                                        </div>
                                        <p className="whitespace-pre-line break-words">{suggestion.content}</p>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <div className="w-40">
                                                <Select
                                                    aria-label={t('statusOf', { name: suggestion.senderName })}
                                                    value={suggestion.status}
                                                    disabled={classify.isPending}
                                                    onChange={(e) => classify.mutate({ id: suggestion.id, status: e.target.value as Exclude<SuggestionStatus, 'new'> })}
                                                >
                                                    {FILTERS.filter((s): s is SuggestionStatus => s !== 'all').map((status) => (
                                                        <option key={status} value={status} disabled={status === 'new'}>{t(`status.${status}`)}</option>
                                                    ))}
                                                </Select>
                                            </div>
                                            {suggestion.senderEmail && (
                                                <a href={`mailto:${encodeURIComponent(suggestion.senderEmail)}`} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-primary hover:underline">
                                                    <Mail className="h-4 w-4" aria-hidden /> {suggestion.senderEmail}
                                                </a>
                                            )}
                                            <Button variant="ghost" size="icon" className="ml-auto" onClick={() => setDeleting(suggestion)} aria-label={t('delete', { name: suggestion.senderName })}><Trash2 className="h-4 w-4" /></Button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
            {hasNextPage && <Button variant="outline" onClick={() => fetchNextPage()} isLoading={isFetchingNextPage}>{tCommon('seeMore')}</Button>}

            {deleting && (
                <ConfirmDialog
                    title={t('deleteTitle')}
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
