'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils/cn';
import { Label } from './label';

interface FieldProps {
    /** id du contrôle */
    id: string;
    label: string;
    optional?: boolean;
    hint?: string;
    error?: string;
    className?: string;
    children: React.ReactNode;
}

/** Libellé, contrôle, puis aide ou erreur. */
export function Field({ id, label, optional, hint, error, className, children }: FieldProps) {
    const t = useTranslations('common');
    return (
        <div className={cn('space-y-2', className)}>
            <Label htmlFor={id}>{label}{optional && <span className="font-normal text-muted-foreground"> ({t('optional')})</span>}</Label>
            {children}
            {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        </div>
    );
}
