'use client';

import { cn } from '@/lib/utils/cn';

interface FilterBarProps<T extends string> {
    /** Nom du filtre pour les lecteurs d'écran */
    label: string;
    options: { value: T; label: string; count?: number }[];
    value: T;
    onChange: (value: T) => void;
}

/** Choix unique parmi quelques filtres, avec un compteur facultatif. */
export function FilterBar<T extends string>({ label, options, value, onChange }: FilterBarProps<T>) {
    return (
        <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto pb-1">
            {options.map((option) => {
                const active = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors',
                            active ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-accent'
                        )}
                    >
                        {option.label}
                        {!!option.count && <span className={cn('tabular-nums', active ? 'opacity-80' : 'text-muted-foreground')}>{option.count}</span>}
                    </button>
                );
            })}
        </div>
    );
}
