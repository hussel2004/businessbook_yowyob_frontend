'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { Ban, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/auth/auth-store';
import { acceptInvitation, declineInvitation, getMyInvitations } from '@/lib/api/team';
import { errorMessage } from '@/lib/api/client';
import { myOrganizationsKey } from '@/lib/hooks/use-my-organizations';

/** Ce que la personne doit savoir avant tout le reste : compte suspendu, invitation à rejoindre une équipe. */
export function AccountNotices() {
    const t = useTranslations('team');
    const tCommon = useTranslations('common');
    const user = useAuthStore((s) => s.user);
    const queryClient = useQueryClient();
    const { data: invitations = [] } = useQuery({ queryKey: ['my-invitations'], queryFn: getMyInvitations });

    const answer = useMutation({
        mutationFn: ({ id, accept }: { id: string; accept: boolean }) => (accept ? acceptInvitation(id) : declineInvitation(id)),
        onSuccess: (_, { accept }) => {
            toast.success(accept ? t('invitationAccepted') : t('invitationDeclined'));
            queryClient.invalidateQueries({ queryKey: ['my-invitations'] });
            queryClient.invalidateQueries({ queryKey: myOrganizationsKey });
        },
        onError: (e) => toast.error(errorMessage(e, tCommon('error'))),
    });

    if (!user?.isSuspended && invitations.length === 0) return null;

    return (
        <div className="space-y-3">
            {user?.isSuspended && (
                <div role="alert" className="flex gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
                    <Ban className="h-5 w-5 shrink-0 text-destructive" aria-hidden />
                    <div>
                        <p className="font-semibold">{t('suspendedTitle')}</p>
                        <p className="text-muted-foreground">
                            {t('suspendedText')} {user.suspensionReason && t('suspendedReason', { reason: user.suspensionReason })}
                        </p>
                    </div>
                </div>
            )}
            {invitations.map((invitation) => (
                <div key={invitation.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
                    <UserPlus className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                    <p className="min-w-0 flex-1 basis-56">
                        {t.rich('invitedBy', {
                            name: invitation.organizationName,
                            role: t(`role.${invitation.role}`),
                            b: (chunks) => <strong>{chunks}</strong>,
                        })}
                    </p>
                    <div className="flex gap-2">
                        <Button size="sm" disabled={answer.isPending} onClick={() => answer.mutate({ id: invitation.id, accept: true })}>
                            {t('accept')}
                        </Button>
                        <Button size="sm" variant="ghost" disabled={answer.isPending} onClick={() => answer.mutate({ id: invitation.id, accept: false })}>
                            {t('decline')}
                        </Button>
                    </div>
                </div>
            ))}
        </div>
    );
}
