'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Archive, ArrowLeft, Ban, Mail, Phone, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/api/client';
import { closeInquiry, deleteInquiry, getInquiry, markInquiryAsRead, markInquiryAsSpam, replyToInquiry, type Inquiry } from '@/lib/api/inquiries';
import { useFormat } from '@/lib/hooks/use-format';
import { contactUrl } from '@/lib/utils/contacts';

export const receivedMessagesKey = (orgId: string) => ['received-messages', orgId];
export const unreadMessagesKey = (orgId: string) => ['unread-messages', orgId];

function Bubble({ author, date, children }: { author: string; date: string; children: string }) {
    const f = useFormat();
    return (
        <div className="rounded-xl bg-muted/60 p-4">
            <p className="mb-1 flex flex-wrap justify-between gap-x-4 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{author}</span> {f.moment(date)}
            </p>
            <p className="whitespace-pre-line break-words text-sm">{children}</p>
        </div>
    );
}

/** Un message et sa réponse, vus par la personne qui l'a écrit ou par l'entreprise. */
export function MessageDetails({ message: known, id, side, onBack }: { message?: Inquiry; id: string; side: 'sender' | 'business'; onBack: () => void }) {
    const t = useTranslations('messages');
    const tCommon = useTranslations('common');
    const { data: message = known, error } = useQuery({ queryKey: ['message', id], queryFn: () => getInquiry(id), enabled: side === 'business' || !known });

    return (
        <article className="space-y-4 rounded-xl border bg-card p-5">
            <Button variant="ghost" size="sm" className="-ml-3 lg:hidden" onClick={onBack}><ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> {tCommon('back')}</Button>
            {!message ? error && <p role="alert" className="text-sm text-muted-foreground">{errorMessage(error, tCommon('loadError'))}</p> : (
                <>
                    <h2 className="text-lg font-semibold">{message.subject || t('noSubject')}</h2>
                    {side === 'business' ? <Received message={message} onDeleted={onBack} /> : <Sent message={message} />}
                </>
            )}
        </article>
    );
}

function Sent({ message }: { message: Inquiry }) {
    const t = useTranslations('messages');
    const name = message.organizationName ?? t('business');
    return (
        <>
            {message.organizationSlug && <Link href={`/business/${message.organizationSlug}`} className="text-sm font-medium text-primary hover:underline">{name}</Link>}
            <Bubble author={t('you')} date={message.createdAt}>{message.message}</Bubble>
            {message.replyMessage
                ? <Bubble author={name} date={message.repliedAt ?? message.createdAt}>{message.replyMessage}</Bubble>
                : <p className="text-sm text-muted-foreground">{t('noReplyYet')}</p>}
        </>
    );
}

function Received({ message, onDeleted }: { message: Inquiry; onDeleted: () => void }) {
    const t = useTranslations('messages');
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    const [reply, setReply] = useState('');
    const [deleting, setDeleting] = useState(false);
    const orgId = message.organizationId;

    // Le message ouvert reste dans la liste, même s'il ne répond plus au filtre choisi
    const keep = (updated: Inquiry) => {
        queryClient.setQueryData(['message', updated.id], updated);
        queryClient.setQueriesData<InfiniteData<Inquiry[]>>({ queryKey: receivedMessagesKey(orgId) }, (old) => old && {
            ...old, pages: old.pages.map((page) => page.map((m) => (m.id === updated.id ? updated : m))),
        });
        queryClient.invalidateQueries({ queryKey: unreadMessagesKey(orgId) });
    };
    const onError = (e: unknown) => toast.error(errorMessage(e, tCommon('error')));
    const read = useMutation({ mutationFn: () => markInquiryAsRead(message.id), onSuccess: keep });
    const answer = useMutation({ mutationFn: () => replyToInquiry(message.id, reply.trim()), onSuccess: (m) => { keep(m); toast.success(t('replySent')); } });
    const close = useMutation({ mutationFn: () => closeInquiry(message.id), onSuccess: (m) => { keep(m); toast.success(t('archived')); }, onError });
    const spam = useMutation({ mutationFn: () => markInquiryAsSpam(message.id), onSuccess: (m) => { keep(m); toast.success(t('markedSpam')); }, onError });
    const remove = useMutation({
        mutationFn: () => deleteInquiry(message.id),
        onSuccess: () => {
            toast.success(t('deleted'));
            queryClient.invalidateQueries({ queryKey: receivedMessagesKey(orgId) });
            queryClient.invalidateQueries({ queryKey: unreadMessagesKey(orgId) });
            onDeleted();
        },
        onError: (e) => { setDeleting(false); onError(e); },
    });

    const isNew = message.status === 'new';
    const { mutate: markRead } = read;
    useEffect(() => { if (isNew) markRead(); }, [isNew, markRead]);

    const phone = message.senderPhone && contactUrl('phone', message.senderPhone);
    const email = message.senderEmail && contactUrl('email', message.senderEmail);

    return (
        <>
            {(phone || email) && (
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {phone && <li><a href={phone} className="inline-flex items-center gap-1.5 text-primary hover:underline"><Phone className="h-4 w-4" aria-hidden /> {message.senderPhone}</a></li>}
                    {email && <li><a href={email} className="inline-flex items-center gap-1.5 break-all text-primary hover:underline"><Mail className="h-4 w-4 shrink-0" aria-hidden /> {message.senderEmail}</a></li>}
                </ul>
            )}
            <Bubble author={message.senderName ?? t('unknown')} date={message.createdAt}>{message.message}</Bubble>
            {message.replyMessage ? <Bubble author={t('yourReply')} date={message.repliedAt ?? message.createdAt}>{message.replyMessage}</Bubble> : message.senderId ? (
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (reply.trim()) answer.mutate(); }}>
                    <Label htmlFor="message-reply">{t('reply')}</Label>
                    <Textarea id="message-reply" rows={4} maxLength={5000} value={reply} onChange={(e) => setReply(e.target.value)} />
                    {answer.error && <Alert variant="error"><AlertDescription>{errorMessage(answer.error, tCommon('error'))}</AlertDescription></Alert>}
                    <Button type="submit" disabled={!reply.trim()} isLoading={answer.isPending}>{t('sendReply')}</Button>
                </form>
            ) : <p className="text-sm text-muted-foreground">{t('noAccount')}</p>}

            <div className="flex flex-wrap gap-1 border-t pt-3">
                {message.status !== 'closed' && <Button variant="ghost" size="sm" isLoading={close.isPending} onClick={() => close.mutate()}><Archive className="mr-2 h-4 w-4" aria-hidden /> {t('archive')}</Button>}
                {message.status !== 'spam' && <Button variant="ghost" size="sm" isLoading={spam.isPending} onClick={() => spam.mutate()}><Ban className="mr-2 h-4 w-4" aria-hidden /> {t('spam')}</Button>}
                <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setDeleting(true)}><Trash2 className="mr-2 h-4 w-4" aria-hidden /> {tCommon('delete')}</Button>
            </div>
            {deleting && (
                <ConfirmDialog
                    title={t('deleteQuestion')}
                    text={t('deleteText')}
                    confirmLabel={tCommon('delete')}
                    isLoading={remove.isPending}
                    onConfirm={() => remove.mutate()}
                    onClose={() => setDeleting(false)}
                />
            )}
        </>
    );
}
