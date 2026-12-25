'use client';

import { useState, type KeyboardEvent } from 'react';
import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { Input } from './input';

interface TagInputProps {
    id?: string;
    placeholder?: string;
    value: string[];
    onChange: (tags: string[]) => void;
    maxTags?: number;
}

/** Quelques mots séparés, validés par Entrée ou une virgule. */
export function TagInput({ id, placeholder, value = [], onChange, maxTags = 10 }: TagInputProps) {
    const t = useTranslations('common');
    const [text, setText] = useState('');
    const full = value.length >= maxTags;

    const add = () => {
        const added = text.split(',').map((tag) => tag.trim()).filter((tag, i, all) => tag && !value.includes(tag) && all.indexOf(tag) === i);
        if (added.length > 0) onChange([...value, ...added].slice(0, maxTags));
        setText('');
    };
    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add();
        } else if (e.key === 'Backspace' && !text && value.length > 0) {
            onChange(value.slice(0, -1));
        }
    };

    return (
        <div className="space-y-2">
            {value.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                    {value.map((tag) => (
                        <li key={tag} className="flex items-center gap-1 rounded-full bg-accent py-1 pl-3 pr-1 text-sm text-accent-foreground">
                            {tag}
                            <button type="button" onClick={() => onChange(value.filter((v) => v !== tag))} className="rounded-full p-1 hover:bg-background" aria-label={t('removeItem', { name: tag })}>
                                <X className="h-3 w-3" aria-hidden />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <Input id={id} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown} onBlur={add} placeholder={full ? t('limitReached') : placeholder} disabled={full} />
        </div>
    );
}
