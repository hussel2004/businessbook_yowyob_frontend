'use client';

import { useEffect, useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { MapPin, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CityInput } from '@/components/ui/city-input';
import { Input } from '@/components/ui/input';
import { getSearchSuggestions } from '@/lib/api/public';
import { useDebounce } from '@/lib/hooks/use-debounce';
import { cn } from '@/lib/utils/cn';

interface SearchBoxProps {
    q?: string;
    city?: string;
    /** Appelé quand la recherche est lancée, pas à chaque lettre */
    onSearch: (search: { q?: string; city?: string }) => void;
    className?: string;
}

/** Quoi et où : le champ de recherche de l'accueil, de la liste et de la carte. */
export function SearchBox({ q = '', city = '', onSearch, className }: SearchBoxProps) {
    const t = useTranslations('search');
    const listId = useId();
    const [text, setText] = useState(q);
    const [place, setPlace] = useState(city);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    useEffect(() => setText(q), [q]);
    useEffect(() => setPlace(city), [city]);

    const term = useDebounce(text.trim(), 300);
    const { data } = useQuery({
        queryKey: ['search-suggestions', term],
        queryFn: () => getSearchSuggestions(term),
        enabled: open && term.length >= 2,
        staleTime: 60_000,
    });
    const suggestions = open && term.length >= 2 ? data ?? [] : [];

    const search = (what: string) => {
        setText(what);
        setOpen(false);
        setActive(-1);
        onSearch({ q: what.trim() || undefined, city: place.trim() || undefined });
    };
    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') setOpen(false);
        if (suggestions.length === 0 || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        // -1 est le texte saisi : on y repasse en faisant le tour
        setActive((i) => ((i + 1 + step + suggestions.length + 1) % (suggestions.length + 1)) - 1);
    };

    return (
        <form
            role="search"
            className={cn('flex flex-col gap-2 rounded-xl border bg-card p-2 shadow-soft sm:flex-row', className)}
            onSubmit={(e) => { e.preventDefault(); search(suggestions[active] ?? text); }}
        >
            <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                    role="combobox"
                    aria-label={t('what')}
                    aria-autocomplete="list"
                    aria-expanded={suggestions.length > 0}
                    aria-controls={listId}
                    aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
                    autoComplete="off"
                    enterKeyHint="search"
                    maxLength={100}
                    placeholder={t('whatPlaceholder')}
                    className="h-11 border-0 bg-transparent pl-11 text-base"
                    value={text}
                    onChange={(e) => { setText(e.target.value); setOpen(true); setActive(-1); }}
                    onKeyDown={onKeyDown}
                    onBlur={() => setOpen(false)}
                />
                <ul id={listId} role="listbox" aria-label={t('what')} hidden={suggestions.length === 0} className="absolute inset-x-0 top-full z-20 mt-3 overflow-hidden rounded-xl border bg-popover py-2 text-left shadow-lg">
                    {suggestions.map((name, i) => (
                        <li
                            key={name}
                            id={`${listId}-${i}`}
                            role="option"
                            aria-selected={i === active}
                            className={cn('cursor-pointer truncate px-4 py-2 text-sm hover:bg-accent', i === active && 'bg-accent')}
                            // Avant le blur du champ, qui refermerait la liste
                            onMouseDown={(e) => { e.preventDefault(); search(name); }}
                        >
                            {name}
                        </li>
                    ))}
                </ul>
            </div>
            <div className="relative border-t sm:w-52 sm:border-l sm:border-t-0">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <CityInput
                    aria-label={t('where')}
                    enterKeyHint="search"
                    maxLength={100}
                    placeholder={t('where')}
                    className="h-11 border-0 bg-transparent pl-11 text-base"
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                />
            </div>
            <Button type="submit" className="h-11 px-6">{t('submit')}</Button>
        </form>
    );
}
