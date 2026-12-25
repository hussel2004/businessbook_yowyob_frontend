'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { UserMinus, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';

import { PageTitle } from '@/components/layout/page-title';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { errorMessage } from '@/lib/api/client';
import { getAssetUrl } from '@/lib/api/endpoints';
import { getMembers, inviteMember, removeMember, updateMemberRole } from '@/lib/api/team';
import { useAuthStore } from '@/lib/auth/auth-store';
import { useCurrentOrganization } from '@/lib/hooks/use-my-organizations';
import type { InvitableRole, TeamMember } from '@/types/team';

const ROLES: InvitableRole[] = ['STAFF', 'MANAGER', 'ADMIN'];
const membersKey = (orgId: string) => ['members', orgId];
const nameOf = (member: TeamMember) => member.name || member.email || '';

/** Les personnes qui travaillent sur l'entreprise, et ce que chacune peut faire. */
export default function TeamPage() {
    const t = useTranslations('team');
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    const myActorId = useAuthStore((s) => s.user?.actorId);
    const { organization, canManageTeam } = useCurrentOrganization();
    const orgId = organization!.id;
    const [inviting, setInviting] = useState(false);
    const [removing, setRemoving] = useState<TeamMember | null>(null);
    const { data: members, isLoading, error, refetch } = useQuery({ queryKey: membersKey(orgId), queryFn: () => getMembers(orgId) });

    const refresh = () => queryClient.invalidateQueries({ queryKey: membersKey(orgId) });
    const onError = (e: unknown) => toast.error(errorMessage(e, tCommon('error')));
    const changeRole = useMutation({
        mutationFn: ({ id, role }: { id: string; role: InvitableRole }) => updateMemberRole(orgId, id, role),
        onSuccess: () => { toast.success(t('roleChanged')); refresh(); },
        onError,
    });
    const remove = useMutation({
        mutationFn: (id: string) => removeMember(orgId, id),
        onSuccess: () => { toast.success(t('removed')); refresh(); },
        onError,
        onSettled: () => setRemoving(null),
    });

    return (
        <div className="space-y-6">
            <PageTitle
                title={t('title')}
                description={t('text')}
                action={canManageTeam && <Button onClick={() => setInviting(true)}><UserPlus className="mr-2 h-4 w-4" aria-hidden /> {t('invite')}</Button>}
            />
            {isLoading ? <Skeleton className="h-48 rounded-xl" />
                : error ? <EmptyState icon="error" title={tCommon('loadError')} action={{ label: tCommon('retry'), onClick: () => refetch() }} /> : (
                    <ul className="divide-y rounded-xl border bg-card">
                        {members?.map((member) => {
                            const manageable = canManageTeam && member.id !== null && member.actorId !== myActorId;
                            const pending = member.status.toUpperCase() !== 'ACTIVE';
                            return (
                                <li key={member.actorId} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                                    <Avatar src={getAssetUrl(member.avatarUrl)} name={nameOf(member)} />
                                    <div className="min-w-0 flex-1 basis-48">
                                        <p className="truncate font-medium">
                                            {nameOf(member)} {member.actorId === myActorId && <span className="font-normal text-muted-foreground">({t('you')})</span>}
                                        </p>
                                        <p className="truncate text-sm text-muted-foreground">{pending ? t('pending') : member.email}</p>
                                    </div>
                                    {manageable ? (
                                        <>
                                            <Select
                                                className="w-44"
                                                value={member.role}
                                                disabled={changeRole.isPending}
                                                aria-label={t('roleOf', { name: nameOf(member) })}
                                                onChange={(e) => changeRole.mutate({ id: member.id!, role: e.target.value as InvitableRole })}
                                            >
                                                {ROLES.map((role) => <option key={role} value={role}>{t(`role.${role}`)}</option>)}
                                            </Select>
                                            <Button variant="ghost" size="icon" onClick={() => setRemoving(member)} aria-label={t('removeName', { name: nameOf(member) })}>
                                                <UserMinus className="h-4 w-4" />
                                            </Button>
                                        </>
                                    ) : <span className="text-sm">{t(`role.${member.role}`)}</span>}
                                </li>
                            );
                        })}
                    </ul>
                )}

            <section className="space-y-2 text-sm">
                <h2 className="font-semibold">{t('rolesTitle')}</h2>
                <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
                    {ROLES.map((role) => <div key={role}><dt className="font-medium">{t(`role.${role}`)}</dt><dd className="text-muted-foreground">{t(`roleText.${role}`)}</dd></div>)}
                </dl>
            </section>

            {inviting && <InviteDialog orgId={orgId} onDone={refresh} onClose={() => setInviting(false)} />}
            {removing && (
                <ConfirmDialog
                    title={t('removeQuestion', { name: nameOf(removing) })}
                    text={t('removeText')}
                    confirmLabel={t('remove')}
                    isLoading={remove.isPending}
                    onConfirm={() => remove.mutate(removing.id!)}
                    onClose={() => setRemoving(null)}
                />
            )}
        </div>
    );
}

function InviteDialog({ orgId, onDone, onClose }: { orgId: string; onDone: () => void; onClose: () => void }) {
    const t = useTranslations('team');
    const tCommon = useTranslations('common');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<InvitableRole>('STAFF');
    const invite = useMutation({
        mutationFn: () => inviteMember(orgId, email.trim(), role),
        onSuccess: () => { toast.success(t('invited')); onDone(); onClose(); },
    });
    return (
        <Modal open onOpenChange={onClose}>
            <form onSubmit={(e) => { e.preventDefault(); invite.mutate(); }}>
                <ModalHeader><ModalTitle>{t('invite')}</ModalTitle></ModalHeader>
                <ModalBody className="space-y-4">
                    {invite.error && <Alert variant="error"><AlertDescription>{errorMessage(invite.error, tCommon('error'))}</AlertDescription></Alert>}
                    <div className="space-y-2">
                        <Label htmlFor="invite-email">{t('email')}</Label>
                        <Input id="invite-email" type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
                        <p className="text-sm text-muted-foreground">{t('emailHint')}</p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="invite-role">{t('roleLabel')}</Label>
                        <Select id="invite-role" value={role} onChange={(e) => setRole(e.target.value as InvitableRole)}>
                            {ROLES.map((r) => <option key={r} value={r}>{t(`role.${r}`)}</option>)}
                        </Select>
                        <p className="text-sm text-muted-foreground">{t(`roleText.${role}`)}</p>
                    </div>
                </ModalBody>
                <ModalFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                    <Button type="submit" isLoading={invite.isPending}>{t('invite')}</Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
