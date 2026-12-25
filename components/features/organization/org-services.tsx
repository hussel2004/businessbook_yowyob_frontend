'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Clock } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useOrderFlow } from '@/components/features/orders/order-flow';
import { getAssetUrl } from '@/lib/api/endpoints';
import { useFormat } from '@/lib/hooks/use-format';
import { useServicePrice } from '@/lib/hooks/use-service-price';
import { cn } from '@/lib/utils/cn';
import type { Service } from '@/types/organization';

function ServiceCard({ service }: { service: Service }) {
    const t = useTranslations('business');
    const tOrders = useTranslations('orders');
    const f = useFormat();
    const price = useServicePrice();
    const { kindOf, request } = useOrderFlow();
    const [expanded, setExpanded] = useState(false);
    const kind = kindOf(service.id);
    const long = (service.description?.length ?? 0) > 110;

    return (
        <article className="flex gap-4 rounded-xl border bg-card p-4">
            {service.imageUrl && (
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-muted">
                    <Image src={getAssetUrl(service.imageUrl) || ''} alt="" fill className="object-cover" />
                </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <h4 className="font-semibold leading-tight">{service.name}</h4>
                {service.description && (
                    <div className="text-sm text-muted-foreground">
                        <p className={cn(!expanded && 'line-clamp-2')}>{service.description}</p>
                        {long && (
                            <button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="mt-1 text-xs font-medium text-primary hover:underline">
                                {t(expanded ? 'seeLess' : 'seeMore')}
                            </button>
                        )}
                    </div>
                )}
                <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-1">
                    <div className="text-sm">
                        <p className="font-semibold tabular-nums">{price(service)}</p>
                        {!!service.durationMinutes && (
                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock className="h-3.5 w-3.5" aria-hidden /> {f.duration(service.durationMinutes)}
                            </p>
                        )}
                    </div>
                    {kind && (
                        <Button size="sm" onClick={() => request(kind, service)} aria-label={`${tOrders(`dialog.${kind}`)} : ${service.name}`}>
                            {tOrders(`dialog.${kind}`)}
                        </Button>
                    )}
                </div>
            </div>
        </article>
    );
}

/** Services de l'entreprise, chacun avec son vrai prix et ce qu'on peut faire avec. */
export function OrgServices({ services }: { services: Service[] }) {
    const t = useTranslations('business');
    if (services.length === 0) return <p className="py-12 text-center text-muted-foreground">{t('noServices')}</p>;
    return (
        <section className="space-y-4">
            <h3 className="text-lg font-semibold">{t('ourServices')}</h3>
            <div className="grid gap-4 lg:grid-cols-2">
                {services.map((service) => <ServiceCard key={service.id} service={service} />)}
            </div>
        </section>
    );
}
