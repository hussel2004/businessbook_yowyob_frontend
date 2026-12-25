'use client';

import { useLocale, useTranslations } from 'next-intl';
import { cn } from '@/lib/utils/cn';
import { hoursText, isOpenNow, nowThere, type DayHours } from '@/lib/utils/opening-hours';

/** « Ouvert » ou « Fermé » à l'instant ; rien si les horaires ne sont pas connus. */
export function OpenBadge({ hours, className }: { hours: DayHours[] | undefined; className?: string }) {
    const t = useTranslations('business');
    const open = isOpenNow(hours);
    if (open == null) return null;
    return (
        <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold', open ? 'text-success-700 dark:text-success-500' : 'text-error-700 dark:text-error-500', className)}>
            <span className="h-2 w-2 rounded-full bg-current" aria-hidden />
            {t(open ? 'openNow' : 'closedNow')}
        </span>
    );
}

/** Horaires de la semaine, le jour en cours en évidence. */
export function OpeningHoursTable({ hours }: { hours: DayHours[] | undefined }) {
    const t = useTranslations('business');
    const locale = useLocale();
    if (!hours?.length) return <p className="text-sm text-muted-foreground">{t('noHours')}</p>;

    const today = nowThere().day;
    // Le 1er janvier 2024 est un lundi
    const dayName = (day: number) => new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, day)));
    return (
        <dl className="space-y-1.5 text-sm">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <div key={day} className={cn('flex justify-between gap-4', day === today ? 'font-semibold' : 'text-muted-foreground')}>
                    <dt className="capitalize">{dayName(day)}</dt>
                    <dd className="text-right tabular-nums">{hoursText(hours.find((h) => (h.dayOfWeek || 7) === day)) || t('closedDay')}</dd>
                </div>
            ))}
        </dl>
    );
}
