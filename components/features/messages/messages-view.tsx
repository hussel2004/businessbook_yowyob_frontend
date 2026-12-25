'use client';

import { useTranslations } from 'next-intl';
import { ListDetail } from '@/components/layout/list-detail';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import type { Inquiry } from '@/lib/api/inquiries';
import { useFormat } from '@/lib/hooks/use-format';
import type { usePagedList } from '@/lib/hooks/use-paged-list';
import { useSelectedParam } from '@/lib/hooks/use-selected-param';
import { cn } from '@/lib/utils/cn';
import { MessageDetails } from './message-details';

interface MessagesViewProps {
    side: 'sender' | 'business';
    messages: Inquiry[];
    query: Omit<ReturnType<typeof usePagedList<Inquiry>>, 'items'>;
    filters?: React.ReactNode;
    empty: React.ReactNode;
}

/** Messages reçus par une entreprise ou envoyés par une personne : la même liste, vue des deux côtés. */
export function MessagesView({ side, messages, query, filters, empty }: MessagesViewProps) {
    const t = useTranslations('messages');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const [selected, select] = useSelectedParam('message');

    return (
        <ListDetail
            hint={messages.length > 0 && t('chooseOne')}
            detail={selected ? <MessageDetails key={selected} id={selected} side={side} message={messages.find((m) => m.id === selected)} onBack={() => select(null)} /> : null}
            list={
                <>
                    {filters}
                    {query.isLoading ? <Skeleton className="h-48 rounded-xl" />
                        : query.isError ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => query.refetch() }} />
                            : messages.length === 0 ? empty : (
                                <ul className="space-y-3">
                                    {messages.map((message) => {
                                        const unread = side === 'business' && message.status === 'new';
                                        return (
                                            <li key={message.id}>
                                                <button
                                                    type="button"
                                                    onClick={() => select(message.id)}
                                                    aria-current={message.id === selected || undefined}
                                                    className={cn('w-full rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary/50', message.id === selected && 'border-primary ring-1 ring-primary')}
                                                >
                                                    <span className="flex items-baseline justify-between gap-3">
                                                        <span className={cn('truncate', unread ? 'font-bold' : 'font-medium')}>
                                                            {side === 'business' ? message.senderName ?? t('unknown') : message.organizationName ?? t('business')}
                                                        </span>
                                                        <span className="shrink-0 text-xs text-muted-foreground">{f.ago(message.createdAt)}</span>
                                                    </span>
                                                    <span className={cn('block truncate text-sm', unread && 'font-semibold')}>{message.subject || t('noSubject')}</span>
                                                    <span className="block truncate text-sm text-muted-foreground">{message.message}</span>
                                                    <span className={cn('mt-1 block text-xs font-medium', unread ? 'text-primary' : message.status === 'replied' ? 'text-success' : 'text-muted-foreground')}>
                                                        {side === 'business' ? t(`status.${message.status}`) : t(message.replyMessage ? 'replyReceived' : 'waitingReply')}
                                                    </span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                    {query.hasNextPage && <Button variant="outline" className="w-full" isLoading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>{tCommon('seeMore')}</Button>}
                </>
            }
        />
    );
}
