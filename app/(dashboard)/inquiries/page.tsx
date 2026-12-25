'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { MessageSquare } from 'lucide-react';

import { MessagesView } from '@/components/features/messages/messages-view';
import { PageTitle } from '@/components/layout/page-title';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { getSentMessages } from '@/lib/api/inquiries';
import { usePagedList } from '@/lib/hooks/use-paged-list';

/** Ce que j'ai écrit aux entreprises, avec leurs réponses. */
export default function MyMessagesPage() {
    return <Suspense><MyMessages /></Suspense>;
}

function MyMessages() {
    const t = useTranslations('messages');
    const { items, ...query } = usePagedList(['sent-messages'], getSentMessages, { refetchInterval: 60_000 });
    return (
        <div className="space-y-6">
            <PageTitle title={t('mineTitle')} description={t('mineText')} />
            <MessagesView
                side="sender"
                messages={items}
                query={query}
                empty={
                    <EmptyState
                        icon={MessageSquare}
                        title={t('mineNone')}
                        description={t('mineNoneText')}
                        action={<Link href="/search" className={buttonVariants()}>{t('findBusiness')}</Link>}
                    />
                }
            />
        </div>
    );
}
