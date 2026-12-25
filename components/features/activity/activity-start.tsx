'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { CheckCircle2 } from 'lucide-react';

import { activateActivity, getActivityTemplates } from '@/lib/api/activity';
import { errorMessage } from '@/lib/api/client';
import { KIND_ICON } from '@/components/features/orders/order-status';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils/cn';
import { useActivityChange } from './use-activity-change';

/** Premier pas : choisir le modèle qui ressemble le plus à l'entreprise. */
export function ActivityStart({ organizationId, isOwner }: { organizationId: string; isOwner: boolean }) {
    const t = useTranslations('activity');
    const tCommon = useTranslations('common');
    const [chosen, setChosen] = useState<string | null>(null);
    const { data: templates, isLoading, error } = useQuery({ queryKey: ['activity-templates'], queryFn: getActivityTemplates });
    const open = useActivityChange(organizationId, (template: string) => activateActivity(organizationId, template), t('opened'));

    return (
        <div className="space-y-6">
            <ol className="grid gap-4 text-sm md:grid-cols-3">
                {(['choose', 'receive', 'answer'] as const).map((step, i) => (
                    <li key={step} className="flex gap-3 rounded-xl border bg-card p-4">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary" aria-hidden>{i + 1}</span>
                        <span>
                            <span className="block font-semibold">{t(`steps.${step}`)}</span>
                            <span className="text-muted-foreground">{t(`steps.${step}Text`)}</span>
                        </span>
                    </li>
                ))}
            </ol>

            {!isOwner ? <p className="rounded-xl bg-muted p-4 text-sm">{t('ownerOnly')}</p> : (
                <section className="space-y-4">
                    <h2 className="text-lg font-semibold" id="template-label">{t('chooseTemplate')}</h2>
                    {isLoading && <Skeleton className="h-40 rounded-xl" />}
                    {error && <Alert variant="error"><AlertDescription>{errorMessage(error, tCommon('loadError'))}</AlertDescription></Alert>}
                    <div role="radiogroup" aria-labelledby="template-label" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {templates?.map((template) => {
                            const selected = chosen === template.code;
                            return (
                                <button
                                    key={template.code}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    onClick={() => setChosen(template.code)}
                                    className={cn('relative flex flex-col gap-2 rounded-xl border bg-card p-4 text-left text-sm transition-colors hover:border-primary/50', selected && 'border-primary ring-1 ring-primary')}
                                >
                                    <span className="pr-6 text-base font-semibold">{template.name}</span>
                                    <span className="text-muted-foreground">{template.description}</span>
                                    <span className="mt-auto flex flex-wrap gap-3 pt-2 text-xs font-medium">
                                        {template.kinds.map((kind) => {
                                            const Icon = KIND_ICON[kind];
                                            return <span key={kind} className="flex items-center gap-1"><Icon className="h-3.5 w-3.5 text-primary" aria-hidden /> {t(`kinds.${kind}`)}</span>;
                                        })}
                                    </span>
                                    {selected && <CheckCircle2 className="absolute right-3 top-3 h-5 w-5 text-primary" aria-hidden />}
                                </button>
                            );
                        })}
                    </div>
                    {open.error && <Alert variant="error"><AlertDescription>{errorMessage(open.error, tCommon('error'))}</AlertDescription></Alert>}
                    <div className="flex flex-wrap items-center gap-4">
                        <Button size="lg" disabled={!chosen} isLoading={open.isPending} onClick={() => chosen && open.mutate(chosen)}>{t('open')}</Button>
                        <p className="text-sm text-muted-foreground">{t('openHint')}</p>
                    </div>
                </section>
            )}
        </div>
    );
}
