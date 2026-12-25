'use client';

import { useFormat } from '@/lib/hooks/use-format';

/** Quelques quantités à comparer, de la plus grande à la plus petite, chiffre au bout de la barre. */
export function RankedBars({ items, empty }: { items: { label: string; value: number }[]; empty: string }) {
    const f = useFormat();
    const ranked = [...items].sort((a, b) => b.value - a.value);
    const max = ranked[0]?.value ?? 0;
    if (max === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>;
    return (
        <ul className="space-y-3 text-sm">
            {ranked.map(({ label, value }) => (
                <li key={label} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-3">
                    <span className="truncate" title={label}>{label}</span>
                    <span className="flex items-center gap-2">
                        {value > 0 && <span className="h-4 rounded-r" style={{ width: `calc((100% - 3.5rem) * ${value / max})`, background: 'var(--chart-1)' }} aria-hidden />}
                        <span className="tabular-nums text-muted-foreground">{f.number(value)}</span>
                    </span>
                </li>
            ))}
        </ul>
    );
}
