'use client';

import { Suspense, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { MessageSquare } from 'lucide-react';

import { receivedMessagesKey, unreadMessagesKey } from '@/components/features/messages/message-details';
import { MessagesView } from '@/components/features/messages/messages-view';
import { PageTitle } from '@/components/layout/page-title';
import { EmptyState } from '@/components/ui/empty-state';
import { FilterBar } from '@/components/ui/filter-bar';
import { getReceivedMessages, getUnreadMessageCount, type InquiryStatus } from '@/lib/api/inquiries';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import { usePagedList } from '@/lib/hooks/use-paged-list';

const FILTERS = ['all', 'new', 'replied', 'closed', 'spam'] as const;
type Filter = (typeof FILTERS)[number];

/** Boîte de réception de l'entreprise, partagée par toute l'équipe. */
export default function ReceivedMessagesPage() {
    return <Suspense><ReceivedMessages /></Suspense>;
}

function ReceivedMessages() {
    const t = useTranslations('messages');
    const orgId = useCurrentOrganization().organization!.id;
    const [filter, setFilter] = useState<Filter>('all');
    const status: InquiryStatus | undefined = filter === 'all' ? undefined : filter;
    const { data: unread } = useQuery({ queryKey: unreadMessagesKey(orgId), queryFn: () => getUnreadMessageCount(orgId), refetchInterval: 60_000 });
    const { items, ...query } = usePagedList([...receivedMessagesKey(orgId), filter], (page, size) => getReceivedMessages(orgId, status, page, size));

    return (
        <div className="space-y-6">
            <PageTitle title={t('receivedTitle')} description={t('receivedText')} />
            <MessagesView
                side="business"
                messages={filter === 'spam' ? items : items.filter((m) => m.status !== 'spam')}
                query={query}
                filters={
                    <FilterBar
                        label={t('receivedTitle')}
                        value={filter}
                        onChange={setFilter}
                        options={FILTERS.map((value) => ({ value, label: t(`filter.${value}`), count: value === 'new' ? unread : undefined }))}
                    />
                }
                empty={<EmptyState icon={MessageSquare} title={t(`empty.${filter}`)} />}
            />
        </div>
    );
}
