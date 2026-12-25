'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { PauseCircle, PlayCircle, RefreshCw } from 'lucide-react';

import { ActivityStart } from '@/components/features/activity/activity-start';
import { EngineJournal } from '@/components/features/activity/engine-journal';
import { RulesEditor } from '@/components/features/activity/rules-editor';
import { ScheduleEditor } from '@/components/features/activity/schedule-editor';
import { managedActivityKey, useActivityChange } from '@/components/features/activity/use-activity-change';
import { PageTitle } from '@/components/layout/page-title';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FilterBar } from '@/components/ui/filter-bar';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { closeActivity, getManagedActivity, setActivityPaused, setOpenBooking, syncCatalog } from '@/lib/api/activity';
import { errorMessage } from '@/lib/api/client';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import { cn } from '@/lib/utils/cn';
import type { ManagedActivity } from '@/types/activity';

/** Vendre en ligne : ouvrir l'activité, puis régler les horaires et les règles. */
export default function ActivityPage() {
    const t = useTranslations('activity');
    const tCommon = useTranslations('common');
    const { organization, isOwner } = useCurrentOrganization();
    const orgId = organization!.id;
    const { data: activity, isLoading, error, refetch } = useQuery({
        queryKey: managedActivityKey(orgId),
        queryFn: () => getManagedActivity(orgId),
    });

    return (
        <div className="space-y-6">
            <PageTitle title={t('title')} description={t(activity && activity.status !== 'NONE' ? 'text' : 'textClosed')} />
            {isLoading ? <Skeleton className="h-64 rounded-xl" />
                : error || !activity ? <EmptyState icon="error" title={errorMessage(error, tCommon('loadError'))} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                    : activity.status === 'NONE' ? <ActivityStart organizationId={orgId} isOwner={isOwner} />
                        : <ActivitySettings orgId={orgId} slug={organization!.slug} activity={activity} isOwner={isOwner} />}
        </div>
    );
}

type Section = 'services' | 'schedule' | 'rules' | 'journal' | 'close';

function ActivitySettings({ orgId, slug, activity, isOwner }: { orgId: string; slug: string; activity: ManagedActivity; isOwner: boolean }) {
    const t = useTranslations('activity');
    const tServices = useTranslations('services');
    const [section, setSection] = useState<Section>('services');
    const [closing, setClosing] = useState(false);
    const paused = activity.status === 'PAUSED';
    const books = activity.kinds.includes('BOOKING');

    const pause = useActivityChange(orgId, (value: boolean) => setActivityPaused(orgId, value), t(paused ? 'resumed' : 'paused'));
    const table = useActivityChange(orgId, (value: boolean) => setOpenBooking(orgId, value), t('saved'));
    const sync = useActivityChange(orgId, () => syncCatalog(orgId), t('synced'));
    const close = useActivityChange(orgId, () => closeActivity(orgId), t('closed'));

    const sections: Section[] = ['services', ...(books ? ['schedule' as const] : []), 'rules', 'journal', ...(isOwner ? ['close' as const] : [])];
    const active = activity.services.filter((s) => s.active);

    return (
        <>
            <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5">
                <span className={cn('h-3 w-3 shrink-0 rounded-full', paused ? 'bg-warning' : 'bg-success')} aria-hidden />
                <div className="min-w-0 flex-1 basis-60">
                    <p className="font-semibold">{t(paused ? 'statePaused' : 'stateOpen')}</p>
                    <p className="text-sm text-muted-foreground">{t(paused ? 'statePausedText' : 'stateOpenText', { template: activity.templateName ?? activity.template ?? '' })}</p>
                </div>
                <Button variant={paused ? 'default' : 'outline'} isLoading={pause.isPending} onClick={() => pause.mutate(!paused)}>
                    {paused ? <PlayCircle className="mr-2 h-4 w-4" aria-hidden /> : <PauseCircle className="mr-2 h-4 w-4" aria-hidden />}
                    {t(paused ? 'resume' : 'pause')}
                </Button>
            </div>

            {!activity.engineAvailable && <Alert variant="warning"><AlertDescription>{t('engineDown')}</AlertDescription></Alert>}
            {activity.catalogPending && (
                <Alert variant="warning">
                    <AlertDescription className="flex flex-wrap items-center gap-3">
                        {t('catalogPending')}
                        <Button size="sm" variant="outline" isLoading={sync.isPending} onClick={() => sync.mutate(undefined)}><RefreshCw className="mr-2 h-4 w-4" aria-hidden /> {t('syncNow')}</Button>
                    </AlertDescription>
                </Alert>
            )}

            <FilterBar label={t('title')} value={section} onChange={setSection} options={sections.map((value) => ({ value, label: t(`sections.${value}`) }))} />

            {section === 'services' && (
                <section className="space-y-4">
                    <div>
                        <h2 className="text-lg font-semibold">{t('servicesTitle')}</h2>
                        <p className="text-sm text-muted-foreground">
                            {t.rich('servicesText', { a: (chunks) => <Link href={`/organizations/${slug}/services`} className="font-medium text-primary hover:underline">{chunks}</Link> })}
                        </p>
                    </div>
                    {active.length === 0 ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t('noActiveService')}</p> : (
                        <ul className="divide-y rounded-xl border bg-card">
                            {active.map((service) => (
                                <li key={service.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                                    <span className="font-medium">{service.name}</span>
                                    <span className={cn(!service.kind && 'text-muted-foreground')}>
                                        {tServices('customerCan')} {tServices(`customerAction.${service.kind ?? 'NONE'}`)}
                                        {!service.kind && !service.priced && <span className="block text-xs">{t('needsPrice')}</span>}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    {books && (
                        <div className="flex items-start gap-4 rounded-xl border bg-card p-4">
                            <div className="min-w-0 flex-1">
                                <p className="font-medium">{t('openBooking')}</p>
                                <p className="text-sm text-muted-foreground">{t('openBookingText')}</p>
                            </div>
                            <Switch checked={activity.openBooking} disabled={table.isPending} onCheckedChange={(on) => table.mutate(on)} aria-label={t('openBooking')} />
                        </div>
                    )}
                </section>
            )}
            {section === 'schedule' && (activity.schedule
                ? <ScheduleEditor key={JSON.stringify(activity.schedule)} organizationId={orgId} schedule={activity.schedule} />
                : <p className="text-sm text-muted-foreground">{t('engineDown')}</p>)}
            {section === 'rules' && (activity.rules
                ? <RulesEditor organizationId={orgId} rules={activity.rules} kinds={activity.kinds} />
                : <p className="text-sm text-muted-foreground">{t('engineDown')}</p>)}
            {section === 'journal' && <EngineJournal organizationId={orgId} />}
            {section === 'close' && (
                <section className="space-y-4 rounded-xl border border-destructive/30 p-5">
                    <div>
                        <h2 className="text-lg font-semibold">{t('closeTitle')}</h2>
                        <p className="text-sm text-muted-foreground">{t('closeText')}</p>
                    </div>
                    <Button variant="destructive" onClick={() => setClosing(true)}>{t('closeAction')}</Button>
                </section>
            )}
            {closing && (
                <ConfirmDialog
                    title={t('closeQuestion')}
                    text={t('closeConfirm')}
                    confirmLabel={t('closeAction')}
                    isLoading={close.isPending}
                    onConfirm={() => close.mutate(undefined, { onSettled: () => setClosing(false) })}
                    onClose={() => setClosing(false)}
                />
            )}
        </>
    );
}
