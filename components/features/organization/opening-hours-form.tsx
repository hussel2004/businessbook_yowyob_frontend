'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { Copy, Plus, X } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { errorMessage } from '@/lib/api/client';
import { setOpeningHours } from '@/lib/api/organization';
import { formatTime, type DayHours } from '@/lib/utils/opening-hours';
import type { OpeningHour } from '@/types/organization';

type State = 'open' | 'closed' | 'allDay';
interface Day {
    state: State;
    /** Une ou deux plages, pour la pause de midi */
    ranges: { from: string; to: string }[];
}

const NUMBERS = [1, 2, 3, 4, 5, 6, 7];

/** Sans horaires connus, on propose une semaine ordinaire plutôt qu'une page vide. */
function toWeek(hours: DayHours[]): Day[] {
    return NUMBERS.map((n) => {
        const day = hours.find((h) => (h.dayOfWeek || 7) === n);
        if (!day) return { state: hours.length === 0 && n < 7 ? 'open' : 'closed', ranges: [{ from: '08:00', to: '18:00' }] };
        const ranges = [[day.opensAt, day.closesAt], [day.opensAt2, day.closesAt2]]
            .flatMap(([from, to]) => (from && to ? [{ from: formatTime(from), to: formatTime(to) }] : []));
        return { state: day.isClosed ? 'closed' : day.is24h ? 'allDay' : 'open', ranges: ranges.length ? ranges : [{ from: '08:00', to: '18:00' }] };
    });
}

const toRequest = (week: Day[]): OpeningHour[] => week.map(({ state, ranges }, i) => ({
    dayOfWeek: i + 1,
    isClosed: state === 'closed',
    is24h: state === 'allDay',
    ...(state === 'open' && {
        opensAt: ranges[0]?.from, closesAt: ranges[0]?.to,
        ...(ranges[1] && { opensAt2: ranges[1].from, closesAt2: ranges[1].to }),
    }),
}));

interface OpeningHoursFormProps {
    branch: { id: string; name?: string; openingHours?: DayHours[] };
    onSaved: () => void;
    onClose: () => void;
}

/** Horaires d'ouverture d'une agence, jour par jour. */
export function OpeningHoursForm({ branch, onSaved, onClose }: OpeningHoursFormProps) {
    const t = useTranslations('branches');
    const tCommon = useTranslations('common');
    const locale = useLocale();
    const [week, setWeek] = useState(() => toWeek(branch.openingHours ?? []));
    const save = useMutation({
        mutationFn: () => setOpeningHours(branch.id, toRequest(week)),
        onSuccess: () => { onSaved(); onClose(); },
    });

    const dayName = (n: number) => new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, n)));
    const change = (index: number, part: Partial<Day>) => setWeek(week.map((d, i) => (i === index ? { ...d, ...part } : d)));
    const changeRange = (index: number, range: number, part: Partial<Day['ranges'][number]>) =>
        change(index, { ranges: week[index]!.ranges.map((r, i) => (i === range ? { ...r, ...part } : r)) });
    const incomplete = week.some((d) => d.state === 'open' && d.ranges.some((r) => !r.from || !r.to));

    return (
        <Modal open onOpenChange={onClose} size="lg">
            <form onSubmit={(e) => { e.preventDefault(); if (!incomplete) save.mutate(); }}>
                <ModalHeader><ModalTitle>{t('hoursOf', { name: branch.name ?? '' })}</ModalTitle></ModalHeader>
                <ModalBody className="divide-y py-0">
                    {week.map((day, i) => (
                        <div key={i} className="grid gap-3 py-4 sm:grid-cols-[7rem_9rem_minmax(0,1fr)]">
                            <span className="pt-2 font-medium capitalize">{dayName(i + 1)}</span>
                            <div>
                                <Select value={day.state} aria-label={dayName(i + 1)} onChange={(e) => change(i, { state: e.target.value as State })}>
                                    {(['open', 'closed', 'allDay'] as const).map((s) => <option key={s} value={s}>{t(`states.${s}`)}</option>)}
                                </Select>
                            </div>
                            {day.state === 'open' && (
                                <div className="space-y-2">
                                    {day.ranges.map((range, r) => (
                                        <div key={r} className="flex items-center gap-2">
                                            <Input type="time" className="w-auto tabular-nums" aria-label={t('opens')} value={range.from} onChange={(e) => changeRange(i, r, { from: e.target.value })} />
                                            <span aria-hidden>–</span>
                                            <Input type="time" className="w-auto tabular-nums" aria-label={t('closes')} value={range.to} onChange={(e) => changeRange(i, r, { to: e.target.value })} />
                                            {r > 0 && <Button type="button" variant="ghost" size="icon" onClick={() => change(i, { ranges: day.ranges.slice(0, 1) })} aria-label={t('removeBreak')}><X className="h-4 w-4" /></Button>}
                                        </div>
                                    ))}
                                    <div className="flex flex-wrap gap-1">
                                        {day.ranges.length === 1 && (
                                            <Button type="button" variant="ghost" size="sm" className="-ml-3" onClick={() => change(i, { ranges: [{ from: day.ranges[0]!.from, to: '12:00' }, { from: '14:00', to: day.ranges[0]!.to }] })}>
                                                <Plus className="mr-1 h-4 w-4" aria-hidden /> {t('addBreak')}
                                            </Button>
                                        )}
                                        <Button type="button" variant="ghost" size="sm" className={day.ranges.length > 1 ? '-ml-3' : ''} onClick={() => setWeek(week.map((d) => (d.state === 'open' ? { ...d, ranges: day.ranges.map((x) => ({ ...x })) } : d)))}>
                                            <Copy className="mr-1 h-4 w-4" aria-hidden /> {t('copyHours')}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </ModalBody>
                <ModalFooter className="flex-wrap gap-2">
                    {incomplete && <p className="mr-auto text-sm text-destructive" role="alert">{t('hoursIncomplete')}</p>}
                    {save.error && <Alert variant="error"><AlertDescription>{errorMessage(save.error, tCommon('error'))}</AlertDescription></Alert>}
                    <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                    <Button type="submit" disabled={incomplete} isLoading={save.isPending}>{tCommon('save')}</Button>
                </ModalFooter>
            </form>
        </Modal>
    );
}
