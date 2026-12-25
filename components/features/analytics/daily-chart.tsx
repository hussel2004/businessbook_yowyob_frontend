'use client';

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts';
import { useLocale } from 'next-intl';
import { useFormat } from '@/lib/hooks/use-format';

export interface ChartSeries<T> {
    key: keyof T & string;
    label: string;
}

const COLORS = ['var(--chart-1)', 'var(--chart-2)'];

function Readout({ active, payload, label }: TooltipContentProps<number, string>) {
    const f = useFormat();
    if (!active || !payload?.length) return null;
    return (
        <div className="rounded-lg border bg-popover p-3 text-sm text-popover-foreground shadow-lg">
            <p className="mb-1 text-muted-foreground">{f.day(String(label))}</p>
            {payload.map((entry) => (
                <p key={entry.name} className="flex items-center gap-2">
                    <span className="h-0.5 w-3 rounded-full" style={{ background: entry.color }} aria-hidden />
                    <strong className="tabular-nums">{f.number(entry.value ?? 0)}</strong>
                    <span className="text-muted-foreground">{entry.name}</span>
                </p>
            ))}
        </div>
    );
}

/** Évolution jour par jour d'une ou deux mesures comparables. Les mêmes chiffres se lisent dans le tableau sous le graphique. */
export function DailyChart<T extends { date: string }>({ data, series, label }: { data: T[]; series: ChartSeries<T>[]; label: string }) {
    const locale = useLocale();
    const f = useFormat();
    const shortDay = (date: string) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(date));
    return (
        <div role="img" aria-label={label} className="h-72 text-xs">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 200 }}>
                <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                    <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" tickFormatter={shortDay} tick={{ fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={{ stroke: 'hsl(var(--border))' }} minTickGap={32} />
                    <YAxis width={36} allowDecimals={false} tickFormatter={f.number} tick={{ fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                    <Tooltip content={Readout} cursor={{ stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1 }} isAnimationActive={false} />
                    {series.length > 1 && <Legend verticalAlign="top" align="left" height={32} iconType="plainline" formatter={(name) => <span className="text-foreground">{name}</span>} />}
                    {series.map((s, i) => (
                        <Line
                            key={s.key}
                            dataKey={s.key}
                            name={s.label}
                            type="linear"
                            stroke={COLORS[i]}
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            dot={false}
                            activeDot={{ r: 5, stroke: 'hsl(var(--card))', strokeWidth: 2 }}
                            isAnimationActive={false}
                        />
                    ))}
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}
