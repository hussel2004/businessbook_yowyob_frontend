'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { FileText } from 'lucide-react';

import { AdminList } from '@/components/features/admin/admin-list';
import { ReasonDialog } from '@/components/features/admin/reason-dialog';
import { DocumentPreview } from '@/components/features/verification/document-preview';
import { DocumentStatus, useDocumentType } from '@/components/features/verification/document-status';
import { PageTitle } from '@/components/layout/page-title';
import { Button } from '@/components/ui/button';
import { approveDocument, getDocuments, rejectDocument } from '@/lib/api/admin';
import { useAction } from '@/lib/hooks/use-action';
import { useFormat } from '@/lib/hooks/use-format';
import type { VerificationDocument } from '@/types/organization';

const FILTERS = ['pending', 'approved', 'rejected', 'ALL'] as const;
const refresh = [['admin'], ['organization'], ['search']];

/** Documents envoyés par les entreprises pour obtenir le badge « vérifiée ». */
export default function VerificationsPage() {
    const t = useTranslations('admin.documents');
    const tVerification = useTranslations('verification');
    const documentType = useDocumentType();
    const f = useFormat();
    const [opened, setOpened] = useState<VerificationDocument | null>(null);
    const [rejecting, setRejecting] = useState<VerificationDocument | null>(null);
    const approve = useAction(approveDocument, { refresh, done: t('done.approved') });
    const reject = useAction(({ id, reason }: { id: string; reason: string }) => rejectDocument(id, reason), {
        refresh, done: t('done.rejected'), onDone: () => setRejecting(null),
    });
    const today = new Date().toISOString().slice(0, 10);

    return (
        <div className="space-y-6">
            <PageTitle title={t('title')} description={t('text')} />
            <AdminList<VerificationDocument, (typeof FILTERS)[number]>
                name="documents"
                filterLabel={t('title')}
                filters={FILTERS.map((value) => ({ value, label: t(`filter.${value}`) }))}
                fetchPage={({ filter, page, size }) => getDocuments({ status: filter, page, size })}
                empty={t('none')}
            >
                {(doc) => (
                    <div className="flex flex-wrap items-start gap-4">
                        <div className="min-w-0 flex-1 basis-60 space-y-1 text-sm text-muted-foreground">
                            <div className="flex flex-wrap items-center gap-2 text-base font-semibold text-foreground">
                                {doc.organizationSlug
                                    ? <Link href={`/business/${doc.organizationSlug}`} className="hover:underline">{doc.organizationName}</Link>
                                    : t('deletedBusiness')}
                                <DocumentStatus status={doc.status} />
                            </div>
                            <p className="font-medium text-foreground">{documentType(doc.documentType)}</p>
                            <p>
                                {[
                                    doc.documentNumber && tVerification('number', { number: doc.documentNumber }),
                                    doc.issuingAuthority && t('issuedBy', { name: doc.issuingAuthority }),
                                    doc.issueDate && t('issuedOn', { date: f.date(doc.issueDate) }),
                                ].filter(Boolean).join(' · ')}
                            </p>
                            {doc.expiryDate && (
                                <p className={doc.expiryDate < today ? 'text-destructive' : undefined}>
                                    {tVerification(doc.expiryDate < today ? 'expiredOn' : 'expiresOn', { date: f.date(doc.expiryDate) })}
                                </p>
                            )}
                            <p>{tVerification('sentOn', { date: f.date(doc.createdAt) })}</p>
                            {doc.notes && <p className="text-foreground">{tVerification('reason', { reason: doc.notes })}</p>}
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" onClick={() => setOpened(doc)}>
                                <FileText className="mr-2 h-4 w-4" aria-hidden /> {tVerification('openElsewhere')}
                            </Button>
                            {doc.status === 'pending' && (
                                <>
                                    <Button size="sm" variant="outline" onClick={() => setRejecting(doc)}>{t('reject')}</Button>
                                    <Button size="sm" disabled={approve.isPending} onClick={() => approve.mutate(doc.id)}>{t('approve')}</Button>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </AdminList>
            {opened && <DocumentPreview title={documentType(opened.documentType)} fileUrl={opened.fileUrl} fileName={opened.fileName} onClose={() => setOpened(null)} />}
            {rejecting && (
                <ReasonDialog
                    title={t('rejectTitle', { name: rejecting.organizationName ?? '' })}
                    text={t('rejectText')}
                    confirmLabel={t('reject')}
                    isLoading={reject.isPending}
                    onConfirm={(reason) => reject.mutate({ id: rejecting.id, reason })}
                    onClose={() => setRejecting(null)}
                />
            )}
        </div>
    );
}
