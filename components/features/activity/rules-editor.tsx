'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Trash2 } from 'lucide-react';

import { addRule, deleteRule } from '@/lib/api/activity';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { useFormat } from '@/lib/hooks/use-format';
import type { ActivityRule, OrderKind, RuleType } from '@/types/activity';
import { useActivityChange } from './use-activity-change';

const TYPES: RuleType[] = ['REMISE_MONTANT', 'REMISE_QUANTITE', 'MONTANT_MINIMUM', 'MONTANT_MAXIMUM', 'QUANTITE_MAXIMUM', 'ALERTE_MONTANT'];
const isDiscount = (type: string) => type.startsWith('REMISE');
const byQuantity = (type: string) => type.includes('QUANTITE');

const parse = (text: string) => Number(text.replace(/\s/g, '').replace(',', '.'));

/** Règles appliquées toutes seules à chaque demande : remises, minimum, maximum, alerte. */
export function RulesEditor({ organizationId, rules, kinds }: { organizationId: string; rules: ActivityRule[]; kinds: OrderKind[] }) {
    const t = useTranslations('activity');
    const f = useFormat();
    // Un devis n'a pas de prix au départ : aucune règle de montant ne peut s'y appliquer
    const priced = kinds.filter((k) => k !== 'QUOTE');
    const [type, setType] = useState<RuleType>('REMISE_MONTANT');
    const [kind, setKind] = useState<OrderKind>(priced[0] ?? 'ORDER');
    const [threshold, setThreshold] = useState('');
    const [discount, setDiscount] = useState('');
    const [invalid, setInvalid] = useState(false);

    const add = useActivityChange(organizationId, () => addRule(organizationId, {
        type, kind, threshold: parse(threshold), ...(isDiscount(type) && { discount: parse(discount) }),
    }), t('ruleAdded'));
    const remove = useActivityChange(organizationId, (id: string) => deleteRule(organizationId, id), t('ruleDeleted'));

    const submit = () => {
        const wrong = !(parse(threshold) > 0) || (isDiscount(type) && !(parse(discount) > 0 && parse(discount) <= 100));
        setInvalid(wrong);
        if (!wrong) add.mutate(undefined, { onSuccess: () => { setThreshold(''); setDiscount(''); } });
    };
    const sentence = (rule: ActivityRule) => rule.type === 'AVANCEE'
        ? t('rules.AVANCEE', { condition: rule.condition ?? '' })
        : t(`rules.${rule.type}`, {
            threshold: byQuantity(rule.type) ? f.number(rule.threshold ?? 0) : f.money(rule.threshold ?? 0),
            discount: f.number(rule.discount ?? 0),
        });

    return (
        <section className="space-y-4">
            <div>
                <h2 className="text-lg font-semibold">{t('rulesTitle')}</h2>
                <p className="text-sm text-muted-foreground">{t('rulesText')}</p>
            </div>
            {rules.length > 0 ? (
                <ul className="divide-y rounded-xl border bg-card">
                    {rules.map((rule) => (
                        <li key={rule.id} className="flex items-center gap-4 p-4 text-sm">
                            <span className="min-w-0 flex-1">
                                <span className="font-medium">{sentence(rule)}</span>
                                {rule.kind && <span className="block text-muted-foreground">{t('ruleOn', { kind: t(`kinds.${rule.kind}`) })}</span>}
                            </span>
                            {rule.type === 'AVANCEE'
                                ? <span className="text-xs text-muted-foreground">{t('advanced')}</span>
                                : <Button variant="ghost" size="icon" disabled={remove.isPending} onClick={() => remove.mutate(rule.id)} aria-label={t('deleteRule')}><Trash2 className="h-4 w-4" /></Button>}
                        </li>
                    ))}
                </ul>
            ) : <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t('noRules')}</p>}

            {priced.length > 0 && (
                <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4 rounded-xl border bg-card p-4" noValidate>
                    <h3 className="font-semibold">{t('newRule')}</h3>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="space-y-2 lg:col-span-2">
                            <Label htmlFor="rule-type">{t('ruleType')}</Label>
                            <Select id="rule-type" value={type} onChange={(e) => { setType(e.target.value as RuleType); setInvalid(false); }}>
                                {TYPES.map((x) => <option key={x} value={x}>{t(`ruleTypes.${x}`)}</option>)}
                            </Select>
                        </div>
                        {priced.length > 1 && (
                            <div className="space-y-2">
                                <Label htmlFor="rule-kind">{t('ruleKind')}</Label>
                                <Select id="rule-kind" value={kind} onChange={(e) => setKind(e.target.value as OrderKind)}>
                                    {priced.map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
                                </Select>
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label htmlFor="rule-threshold">{t(byQuantity(type) ? 'thresholdQuantity' : 'thresholdAmount')}</Label>
                            <Input id="rule-threshold" inputMode="decimal" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
                        </div>
                        {isDiscount(type) && (
                            <div className="space-y-2">
                                <Label htmlFor="rule-discount">{t('discountPercent')}</Label>
                                <Input id="rule-discount" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} />
                            </div>
                        )}
                    </div>
                    {invalid && <p className="text-sm text-destructive" role="alert">{t('ruleInvalid')}</p>}
                    <Button type="submit" isLoading={add.isPending}>{t('addRule')}</Button>
                </form>
            )}
        </section>
    );
}
