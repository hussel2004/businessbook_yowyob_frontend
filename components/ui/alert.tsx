import * as React from 'react';
import { AlertCircle, CheckCircle2, Info, XCircle } from 'lucide-react';

import { cn } from '@/lib/utils/cn';

const VARIANTS = {
    info: { icon: Info, className: 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100' },
    success: { icon: CheckCircle2, className: 'border-green-200 bg-green-50 text-green-900 dark:border-green-800 dark:bg-green-950 dark:text-green-100' },
    warning: { icon: AlertCircle, className: 'border-yellow-200 bg-yellow-50 text-yellow-900 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-100' },
    error: { icon: XCircle, className: 'border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100' },
} as const;

/** Message qui reste à l'écran, près de ce qu'il concerne. Seule une erreur interrompt un lecteur d'écran. */
export function Alert({ variant = 'info', className, children }: { variant?: keyof typeof VARIANTS; className?: string; children: React.ReactNode }) {
    const { icon: Icon, className: colors } = VARIANTS[variant];
    return (
        <div role={variant === 'error' ? 'alert' : 'status'} className={cn('flex w-full gap-3 rounded-lg border p-4', colors, className)}>
            <Icon className="h-5 w-5 shrink-0" aria-hidden />
            <div className="min-w-0 flex-1">{children}</div>
        </div>
    );
}

export function AlertDescription({ className, children }: { className?: string; children: React.ReactNode }) {
    return <div className={cn('text-sm leading-relaxed', className)}>{children}</div>;
}
