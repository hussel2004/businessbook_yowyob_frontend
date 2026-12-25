'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { BadgeCheck, Eye, FileText, Lock, Plus, Trash2 } from 'lucide-react';

import { DocumentForm } from '@/components/features/verification/document-form';
import { DocumentPreview } from '@/components/features/verification/document-preview';
import { DocumentStatus, useDocumentType } from '@/components/features/verification/document-status';
import { PageTitle } from '@/components/layout/page-title';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { deleteVerificationDocument, getVerificationDocuments } from '@/lib/api/organization';
import { useAction } from '@/lib/hooks/use-action';
import { useFormat } from '@/lib/hooks/use-format';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import { toDay } from '@/lib/utils/promotion';
import type { VerificationDocument } from '@/types/organization';

/** Pièces envoyées à l'administration pour obtenir le badge « Entreprise vérifiée ». */
export default function VerificationPage() {
    const t = useTranslations('verification');
    const tCommon = useTranslations('common');
    const f = useFormat();
    const documentType = useDocumentType();
    const organization = useCurrentOrganization().organization!;
    const [sending, setSending] = useState(false);
    const [viewing, setViewing] = useState<VerificationDocument | null>(null);
    const [deleting, setDeleting] = useState<VerificationDocument | null>(null);

    const queryKey = ['organization-verification', organization.id];
    const { data: documents, isLoading, error, refetch } = useQuery({ queryKey, queryFn: () => getVerificationDocuments(organization.id) });
    const remove = useAction((document: VerificationDocument) => deleteVerificationDocument(document.id), {
        refresh: [queryKey], done: t('deleted'), onDone: () => setDeleting(null),
    });
    const send = { label: t('send'), onClick: () => setSending(true) };

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('title')}
                description={t('text')}
                action={<Button onClick={send.onClick}><Plus className="mr-2 h-4 w-4" aria-hidden /> {send.label}</Button>}
            />
            {organization.isVerified && (
                <p className="flex items-center gap-3 rounded-xl border border-success/30 bg-success/5 p-4">
                    <BadgeCheck className="h-6 w-6 shrink-0 text-success" aria-hidden />
                    <span>
                        <span className="font-semibold">{t('verified')}</span>
                        {organization.verifiedAt && <span className="text-sm text-muted-foreground"> {t('verifiedSince', { date: f.date(organization.verifiedAt) })}</span>}
                    </span>
                </p>
            )}

            {isLoading ? <Skeleton className="h-40 rounded-xl" />
                : error ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} />
                    : !documents?.length ? <EmptyState icon={FileText} title={t('none')} description={t('noneText')} action={send} />
                        : (
                            <>
                                <ul className="space-y-3">
                                    {documents.map((document) => {
                                        const name = documentType(document.documentType);
                                        const isExpired = !!document.expiryDate && document.expiryDate < toDay(new Date());
                                        return (
                                            <li key={document.id} className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
                                                <div className="min-w-0 flex-1 basis-64 space-y-1">
                                                    <p className="flex flex-wrap items-center gap-2 font-semibold">{name} <DocumentStatus status={document.status} /></p>
                                                    <p className="text-sm text-muted-foreground">
                                                        {[
                                                            document.documentNumber && t('number', { number: document.documentNumber }),
                                                            t('sentOn', { date: f.date(document.createdAt) }),
                                                            document.expiryDate && t(isExpired ? 'expiredOn' : 'expiresOn', { date: f.date(document.expiryDate) }),
                                                        ].filter(Boolean).join(' · ')}
                                                    </p>
                                                    {document.status === 'rejected' && document.notes && <p className="text-sm text-destructive">{t('reason', { reason: document.notes })}</p>}
                                                </div>
                                                <div className="flex gap-1">
                                                    <Button variant="ghost" size="icon" onClick={() => setViewing(document)} aria-label={t('open', { name })}><Eye className="h-4 w-4" /></Button>
                                                    {document.status !== 'approved' && (
                                                        <Button variant="ghost" size="icon" onClick={() => setDeleting(document)} aria-label={t('delete', { name })}><Trash2 className="h-4 w-4" /></Button>
                                                    )}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                                <p className="flex items-center gap-2 text-sm text-muted-foreground"><Lock className="h-4 w-4 shrink-0" aria-hidden /> {t('private')}</p>
                            </>
                        )}

            {sending && <DocumentForm organizationId={organization.id} onClose={() => setSending(false)} />}
            {viewing && <DocumentPreview title={documentType(viewing.documentType)} fileUrl={viewing.fileUrl} fileName={viewing.fileName} onClose={() => setViewing(null)} />}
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
