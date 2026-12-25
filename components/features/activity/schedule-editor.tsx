'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Copy, Plus, X } from 'lucide-react';

import { setSchedule } from '@/lib/api/activity';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useFormat } from '@/lib/hooks/use-format';
import type { OpeningRange } from '@/types/activity';
import { useActivityChange } from './use-activity-change';

const DAYS = [1, 2, 3, 4, 5, 6, 7];
const STEPS = [15, 20, 30, 45, 60, 90, 120];
const MAX_RANGES = 50;

type Range = Omit<OpeningRange, 'day'>;
type Week = Record<number, Range[]>;

const toWeek = (ranges: OpeningRange[]): Week =>
    Object.fromEntries(DAYS.map((day) => [day, ranges.filter((r) => r.day === day).map(({ day: _, ...range }) => range).sort((a, b) => a.start.localeCompare(b.start))]));

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
/** Une fin à 00:00 veut dire minuit */
const endOf = (range: Range) => minutes(range.end) || 24 * 60;

/** Premier jour dont les heures ne tiennent pas : fin avant le début, plages qui se chevauchent. */
export function firstWrongDay(week: Week): number | null {
    return DAYS.find((day) => {
        const ranges = [...(week[day] ?? [])].sort((a, b) => a.start.localeCompare(b.start));
        return ranges.some((r, i) => !r.start || !r.end || endOf(r) - minutes(r.start) < r.stepMinutes || !(r.places >= 1)
            || (i > 0 && minutes(r.start) < endOf(ranges[i - 1]!)));
    }) ?? null;
}

/** Heures où les clients peuvent réserver, jour par jour. */
export function ScheduleEditor({ organizationId, schedule, disabled }: { organizationId: string; schedule: OpeningRange[]; disabled?: boolean }) {
    const t = useTranslations('activity');
    const f = useFormat();
    const locale = useLocale();
    const [week, setWeek] = useState<Week>(() => toWeek(schedule));
    const [wrong, setWrong] = useState<number | null>(null);
    const save = useActivityChange(organizationId, (ranges: OpeningRange[]) => setSchedule(organizationId, ranges), t('scheduleSaved'));

    const dayName = (day: number) => new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, day)));
    const change = (day: number, ranges: Range[]) => { setWeek({ ...week, [day]: ranges }); setWrong(null); };
    const changeOne = (day: number, index: number, part: Partial<Range>) =>
        change(day, week[day]!.map((r, i) => (i === index ? { ...r, ...part } : r)));
    const add = (day: number) => {
        const last = week[day]!.at(-1);
        change(day, [...week[day]!, last ? { ...last, start: last.end, end: '' } : { start: '08:00', end: '17:00', stepMinutes: 30, places: 1 }]);
    };

    const all = DAYS.flatMap((day) => week[day]!.map((range) => ({ day, ...range })));
    const submit = () => {
        const problem = firstWrongDay(week);
        setWrong(problem);
        if (problem === null) save.mutate(all);
    };

    return (
        <section className="space-y-4">
            <div>
                <h2 className="text-lg font-semibold">{t('scheduleTitle')}</h2>
                <p className="text-sm text-muted-foreground">{t('scheduleText')}</p>
            </div>
            <fieldset disabled={disabled || save.isPending} className="divide-y rounded-xl border bg-card">
                {DAYS.map((day) => {
                    const ranges = week[day]!;
                    return (
                        <div key={day} className="grid gap-3 p-4 sm:grid-cols-[7rem_minmax(0,1fr)]">
                            <p className="pt-2 font-medium capitalize">{dayName(day)}</p>
                            <div className="space-y-3">
                                {ranges.length === 0 && <p className="pt-2 text-sm text-muted-foreground">{t('noBookingDay')}</p>}
                                {ranges.map((range, i) => (
                                    <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
                                        <Input type="time" aria-label={t('from')} className="w-auto tabular-nums" value={range.start} onChange={(e) => changeOne(day, i, { start: e.target.value })} />
                                        <span aria-hidden>–</span>
                                        <Input type="time" aria-label={t('to')} className="w-auto tabular-nums" value={range.end} onChange={(e) => changeOne(day, i, { end: e.target.value })} />
                                        <label className="flex items-center gap-2">
                                            <span className="text-muted-foreground">{t('every')}</span>
                                            <Select value={range.stepMinutes} onChange={(e) => changeOne(day, i, { stepMinutes: Number(e.target.value) })} className="w-28">
                                                {Array.from(new Set([...STEPS, range.stepMinutes])).sort((a, b) => a - b).map((step) => <option key={step} value={step}>{f.duration(step)}</option>)}
                                            </Select>
                                        </label>
                                        <label className="flex items-center gap-2">
                                            <Input type="number" min={1} max={1000} className="w-20 tabular-nums" value={range.places || ''} onChange={(e) => changeOne(day, i, { places: Math.trunc(Number(e.target.value)) })} />
                                            <span className="text-muted-foreground">{t('places', { count: range.places || 0 })}</span>
                                        </label>
                                        <Button type="button" variant="ghost" size="icon" onClick={() => change(day, ranges.filter((_, j) => j !== i))} aria-label={t('removeRange')}><X className="h-4 w-4" /></Button>
                                    </div>
                                ))}
                                <div className="flex flex-wrap gap-1">
                                    <Button type="button" variant="ghost" size="sm" className="-ml-3" disabled={all.length >= MAX_RANGES} onClick={() => add(day)}>
                                        <Plus className="mr-1 h-4 w-4" aria-hidden /> {t(ranges.length ? 'addRange' : 'openDay')}
                                    </Button>
                                    {ranges.length > 0 && (
                                        <Button type="button" variant="ghost" size="sm" onClick={() => { setWeek(Object.fromEntries(DAYS.map((d) => [d, week[d]!.length || d === day ? ranges.map((r) => ({ ...r })) : []]))); setWrong(null); }}>
                                            <Copy className="mr-1 h-4 w-4" aria-hidden /> {t('copyToOpenDays')}
                                        </Button>
                                    )}
                                </div>
                                {wrong === day && <p className="text-sm text-destructive" role="alert">{t('wrongRange')}</p>}
                            </div>
                        </div>
                    );
                })}
            </fieldset>
            <Button onClick={submit} disabled={disabled} isLoading={save.isPending}>{t('saveSchedule')}</Button>
        </section>
    );
}
