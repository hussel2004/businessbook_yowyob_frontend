'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Flag } from 'lucide-react';

import { AdminList } from '@/components/features/admin/admin-list';
import { ReasonDialog } from '@/components/features/admin/reason-dialog';
import { PageTitle } from '@/components/layout/page-title';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StarRating } from '@/components/ui/star-rating';
import { decideReport, getReports } from '@/lib/api/admin';
import { REPORT_REASONS } from '@/lib/api/reviews';
import { useAction } from '@/lib/hooks/use-action';
import { useFormat } from '@/lib/hooks/use-format';
import type { ReportDecision, ReviewReport } from '@/types/admin';

const FILTERS = ['PENDING', 'RESOLVED', 'DISMISSED', 'ALL'] as const;
const refresh = [['admin'], ['organization']];

/** Avis signalés par les visiteurs : les garder, avertir leur auteur ou les retirer. */
export default function ReportsPage() {
    const t = useTranslations('admin.reports');
    const tReviews = useTranslations('reviews');
    const f = useFormat();
    const [dialog, setDialog] = useState<{ action: 'DELETE' | 'WARN'; report: ReviewReport } | null>(null);
    const decide = useAction(({ report, action, notes }: { report: ReviewReport; action: ReportDecision; notes?: string }) => decideReport(report.id, action, notes), {
        refresh, done: (_result, { action }) => t(`done.${action}`), onDone: () => setDialog(null),
    });
    const reason = (report: ReviewReport) => tReviews(`reasons.${REPORT_REASONS.find((known) => known === report.reason.toLowerCase()) ?? 'other'}`);

    return (
        <div className="space-y-6">
            <PageTitle title={t('title')} description={t('text')} />
            <AdminList<ReviewReport, (typeof FILTERS)[number]>
                name="reports"
                filterLabel={t('title')}
                filters={FILTERS.map((value) => ({ value, label: t(`filter.${value}`) }))}
                fetchPage={({ filter, page, size }) => getReports({ status: filter, page, size })}
                empty={t('none')}
            >
                {(report) => (
                    <div className="space-y-4">
                        <div className="space-y-1 text-sm">
                            <p className="flex flex-wrap items-center gap-2 font-semibold">
                                <Flag className="h-4 w-4 text-secondary" aria-hidden /> {reason(report)}
                                {report.reportCount > 1 && <Badge variant="outline">{t('count', { count: report.reportCount })}</Badge>}
                            </p>
                            {report.description && <p>{report.description}</p>}
                            <p className="text-muted-foreground">{t('by', { name: report.reporterName ?? t('someone'), date: f.date(report.createdAt) })}</p>
                        </div>
                        <blockquote className="space-y-2 rounded-lg bg-muted/60 p-4 text-sm">
                            <div className="flex flex-wrap items-center gap-2">
                                <StarRating rating={report.targetRating} size="sm" />
                                {report.targetStatus === 'flagged' && <Badge variant="warning">{t('hidden')}</Badge>}
                            </div>
                            {report.targetTitle && <p className="font-semibold">{report.targetTitle}</p>}
                            {report.targetContent && <p className="whitespace-pre-line">{report.targetContent}</p>}
                            <footer className="text-muted-foreground">
                                {t.rich('author', {
                                    name: report.targetAuthor ?? t('someone'),
                                    business: () => (report.organizationSlug
                                        ? <Link href={`/business/${report.organizationSlug}`} className="font-medium text-foreground hover:underline">{report.organizationName}</Link>
                                        : '–'),
                                })}
                            </footer>
                        </blockquote>
                        {report.status === 'PENDING' ? (
                            <div className="flex flex-wrap justify-end gap-2">
                                <Button size="sm" variant="outline" disabled={decide.isPending} onClick={() => decide.mutate({ report, action: 'DISMISS' })}>{t('action.DISMISS')}</Button>
                                <Button size="sm" variant="outline" onClick={() => setDialog({ action: 'WARN', report })}>{t('action.WARN')}</Button>
                                <Button size="sm" variant="destructive" onClick={() => setDialog({ action: 'DELETE', report })}>{t('action.DELETE')}</Button>
                            </div>
                        ) : (
                            <p className="text-sm">
                                <strong>{t(`decision.${report.actionTaken ?? 'none'}`)}</strong>
                                {report.resolvedAt && <span className="text-muted-foreground"> · {f.date(report.resolvedAt)}</span>}
                                {report.moderatorNotes && <span className="block text-muted-foreground">{report.moderatorNotes}</span>}
                            </p>
                        )}
                    </div>
                )}
            </AdminList>
            {dialog && (
                <ReasonDialog
                    title={t(`confirm.${dialog.action}`)}
                    text={t(`confirmText.${dialog.action}`)}
                    confirmLabel={t(`action.${dialog.action}`)}
                    destructive={dialog.action === 'DELETE'}
                    optional={dialog.action === 'DELETE'}
                    isLoading={decide.isPending}
                    onConfirm={(notes) => decide.mutate({ ...dialog, notes })}
                    onClose={() => setDialog(null)}
                />
            )}
        </div>
    );
}
