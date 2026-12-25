'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { getEngineEvents } from '@/lib/api/activity';
import { errorMessage } from '@/lib/api/client';
import { Skeleton } from '@/components/ui/skeleton';
import { useFormat } from '@/lib/hooks/use-format';

const KNOWN = ['EN_COURS', 'COMPLETEE', 'COMPENSEE'] as const;

/** Ce que Business Core a réellement exécuté pour l'entreprise, sans embellir. */
export function EngineJournal({ organizationId }: { organizationId: string }) {
    const t = useTranslations('activity');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const { data: events, isLoading, error } = useQuery({
        queryKey: ['engine-events', organizationId],
        queryFn: () => getEngineEvents(organizationId),
        staleTime: 0,
    });

    return (
        <section className="space-y-4">
            <div>
                <h2 className="text-lg font-semibold">{t('journalTitle')}</h2>
                <p className="text-sm text-muted-foreground">{t('journalText')}</p>
            </div>
            {isLoading ? <Skeleton className="h-40 rounded-xl" />
                : error ? <p role="alert" className="text-sm text-muted-foreground">{errorMessage(error, tCommon('loadError'))}</p>
                    : !events?.length ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t('journalEmpty')}</p>
                        : (
                            <div className="overflow-x-auto rounded-xl border bg-card">
                                <table className="w-full min-w-[40rem] text-left text-sm">
                                    <thead className="border-b text-xs text-muted-foreground">
                                        <tr>{(['when', 'operation', 'amount', 'state', 'sale'] as const).map((c) => <th key={c} scope="col" className="p-3 font-medium">{t(`journal.${c}`)}</th>)}</tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {events.map((event) => {
                                            const status = KNOWN.find((s) => s === event.status);
                                            return (
                                                <tr key={event.id} className="align-top">
                                                    <td className="whitespace-nowrap p-3">{f.moment(event.createdAt)}</td>
                                                    <td className="p-3">
                                                        {event.kind ? t(`kinds.${event.kind}`) : event.operation}
                                                        {event.slot && <span className="block text-muted-foreground">{f.slot(event.slot)}</span>}
                                                        {event.notes.map((note) => <span key={note} className="block text-xs text-muted-foreground">{note}</span>)}
                                                    </td>
                                                    <td className="whitespace-nowrap p-3 tabular-nums">{event.amount == null ? '–' : f.money(event.amount, event.currency ?? undefined)}</td>
                                                    <td className="p-3">{status ? t(`journalStatus.${status}`) : event.status}</td>
                                                    <td className="p-3 text-muted-foreground">{t(event.sentToKernel ? 'inKernel' : 'notInKernel')}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
        </section>
    );
}
