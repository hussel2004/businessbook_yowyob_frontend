'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { getSlots } from '@/lib/api/activity';
import { errorMessage } from '@/lib/api/client';
import { useFormat } from '@/lib/hooks/use-format';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils/cn';
import type { Slot } from '@/types/activity';

const DAYS_SHOWN = 21;

/** Prochains jours d'ouverture, « AAAA-MM-JJ », comptés depuis aujourd'hui chez l'entreprise. */
export function nextOpenDays(openDays: number[], timeZone: string, now = new Date()): string[] {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    const start = Date.parse(`${today}T00:00:00Z`);
    return Array.from({ length: DAYS_SHOWN }, (_, i) => new Date(start + i * 86_400_000))
        .filter((d) => openDays.includes(d.getUTCDay() || 7))
        .map((d) => d.toISOString().slice(0, 10));
}

interface SlotPickerProps {
    orgId: string;
    serviceId?: string;
    openDays: number[];
    timeZone: string;
    /** Places nécessaires : un créneau qui n'en a pas assez n'est pas proposé */
    places: number;
    value: Slot | null;
    onChange: (slot: Slot | null) => void;
}

export function SlotPicker({ orgId, serviceId, openDays, timeZone, places, value, onChange }: SlotPickerProps) {
    const t = useTranslations('orders');
    const f = useFormat();
    const days = useMemo(() => nextOpenDays(openDays, timeZone), [openDays, timeZone]);
    const [day, setDay] = useState(days[0]);
    const chosen = useRef(false);

    const { data: slots = [], isLoading, isFetched, error } = useQuery({
        queryKey: ['slots', orgId, serviceId ?? null, day],
        queryFn: () => getSlots(orgId, day!, serviceId),
        enabled: !!day,
        staleTime: 0,
    });
    const free = slots.some((s) => s.freePlaces >= places);

    // Aujourd'hui est souvent déjà passé ou complet : on avance jusqu'au premier jour libre, sauf si on a choisi
    useEffect(() => {
        if (chosen.current || !isFetched || free || error) return;
        const next = days[days.indexOf(day!) + 1];
        if (next && days.indexOf(next) < 8) setDay(next);
    }, [day, days, error, free, isFetched]);

    if (days.length === 0) return <p className="text-sm text-muted-foreground">{t('noOpenDay')}</p>;

    const periods = (['morning', 'afternoon', 'evening'] as const).map((period) => ({
        period,
        slots: slots.filter((s) => {
            const hour = Number(s.start.slice(11, 13));
            return period === 'morning' ? hour < 12 : period === 'afternoon' ? hour >= 12 && hour < 18 : hour >= 18;
        }),
    })).filter((p) => p.slots.length > 0);

    return (
        <div className="space-y-4">
            <div className="flex gap-2 overflow-x-auto pb-2" role="group" aria-label={t('chooseDay')}>
                {days.map((d) => {
                    const [weekday, ...date] = f.day(d).split(' ');
                    return (
                        <button
                            key={d}
                            type="button"
                            aria-pressed={d === day}
                            onClick={() => { chosen.current = true; setDay(d); onChange(null); }}
                            className={cn(
                                'min-w-[5.5rem] shrink-0 rounded-lg border px-3 py-2 text-center text-xs transition-colors',
                                d === day ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/50 hover:bg-accent'
                            )}
                        >
                            <span className="block font-semibold capitalize">{weekday}</span>
                            {date.join(' ')}
                        </button>
                    );
                })}
            </div>

            {isLoading ? (
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-10" />)}
                </div>
            ) : error ? (
                <p className="text-sm text-destructive" role="alert">{errorMessage(error, t('slotsError'))}</p>
            ) : !free ? (
                <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">{t('dayFull')}</p>
            ) : (
                periods.map(({ period, slots: list }) => (
                    <div key={period} className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground">{t(period)}</p>
                        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                            {list.map((slot) => {
                                const full = slot.freePlaces < places;
                                const selected = value?.start === slot.start;
                                return (
                                    <button
                                        key={slot.start}
                                        type="button"
                                        disabled={full}
                                        aria-pressed={selected}
                                        onClick={() => onChange(slot)}
                                        title={full ? t('full') : t('freePlaces', { count: slot.freePlaces })}
                                        className={cn(
                                            'h-10 rounded-lg border text-sm font-medium tabular-nums transition-colors',
                                            selected ? 'border-primary bg-primary text-primary-foreground'
                                                : full ? 'cursor-not-allowed border-dashed text-muted-foreground/60 line-through'
                                                    : 'hover:border-primary hover:bg-accent'
                                        )}
                                    >
                                        {f.time(slot.start)}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}
