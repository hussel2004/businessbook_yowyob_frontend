'use client';

import { forwardRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Eye, EyeOff, Minus } from 'lucide-react';
import { Input, type InputProps } from '@/components/ui/input';
import { PASSWORD_RULES } from '@/lib/utils/account';
import { cn } from '@/lib/utils/cn';

/** Mot de passe, avec un bouton pour le lire : c'est ce qui évite de le demander deux fois. */
export const PasswordInput = forwardRef<HTMLInputElement, InputProps>((props, ref) => {
    const t = useTranslations('auth');
    const [visible, setVisible] = useState(false);
    const Icon = visible ? EyeOff : Eye;
    return (
        <div className="relative">
            <Input ref={ref} className="pr-11" {...props} type={visible ? 'text' : 'password'} />
            <button
                type="button"
                aria-pressed={visible}
                aria-label={t('showPassword')}
                onClick={() => setVisible(!visible)}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
                <Icon className="h-4 w-4" aria-hidden />
            </button>
        </div>
    );
});
PasswordInput.displayName = 'PasswordInput';

/** Règles du mot de passe, cochées au fil de la saisie. */
export function PasswordRules({ value }: { value: string }) {
    const t = useTranslations('auth');
    return (
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {PASSWORD_RULES.map(({ key, test }) => {
                const met = test.test(value);
                const Icon = met ? Check : Minus;
                return (
                    <li key={key} className={cn('flex items-center gap-1.5', met && 'text-foreground')}>
                        <Icon className={cn('h-3.5 w-3.5 shrink-0', met && 'text-success-600')} aria-hidden /> {t(key)}
                    </li>
                );
            })}
        </ul>
    );
}
