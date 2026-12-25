'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { CalendarCheck, FileText, ShoppingBag } from 'lucide-react';

import { getActivity } from '@/lib/api/activity';
import { useAuthStore } from '@/lib/auth/auth-store';
import { AuthPromptModal } from '@/components/ui/auth-prompt-modal';
import { Button } from '@/components/ui/button';
import type { OrderKind, PublicActivity } from '@/types/activity';
import type { Service } from '@/types/organization';
import { OrderDialog, type OrderTarget } from './order-dialog';

interface OrderFlow {
    activity: PublicActivity | undefined;
    /** Comment on obtient ce service ici, ou undefined s'il est seulement présenté */
    kindOf: (serviceId: string) => OrderKind | undefined;
    request: (kind: OrderKind, service?: Service) => void;
}

const OrderFlowContext = createContext<OrderFlow | null>(null);

export function useOrderFlow(): OrderFlow {
    const flow = useContext(OrderFlowContext);
    if (!flow) throw new Error('useOrderFlow doit être utilisé dans <OrderFlowProvider />');
    return flow;
}

/** Paramètre d'adresse qui garde l'intention pendant la connexion : ?demande=BOOKING:<service> */
const INTENT = 'demande';

/**
 * Commander depuis une fiche : charge ce que l'entreprise propose, demande la connexion si besoin puis rouvre la
 * bonne fenêtre au retour.
 */
export function OrderFlowProvider({ organization, services, children }: {
    organization: { id: string; longName: string }; services: Service[]; children: ReactNode;
}) {
    const t = useTranslations('orders');
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const pathname = usePathname();
    const intent = useSearchParams()?.get(INTENT);
    const [target, setTarget] = useState<OrderTarget | null>(null);
    const [login, setLogin] = useState<OrderTarget | null>(null);
    const resumed = useRef(false);

    const { data: activity } = useQuery({
        queryKey: ['activity', organization.id],
        queryFn: () => getActivity(organization.id),
        staleTime: 60_000,
    });
    const open = activity?.status === 'ACTIVE';

    const flow = useMemo<OrderFlow>(() => ({
        activity,
        kindOf: (serviceId) => (open ? activity?.services[serviceId] : undefined),
        request: (kind, service) => (isAuthenticated ? setTarget : setLogin)({ kind, service }),
    }), [activity, isAuthenticated, open]);

    // De retour de la connexion : on reprend où la personne s'était arrêtée
    useEffect(() => {
        if (resumed.current || !intent || !isAuthenticated || !open || !activity) return;
        const [kind, serviceId] = intent.split(':') as [OrderKind, string?];
        const service = services.find((s) => s.id === serviceId);
        if (serviceId && !service) return;
        resumed.current = true;
        window.history.replaceState(null, '', pathname);
        if (service ? activity.services[service.id] === kind : activity.kinds.includes(kind)) setTarget({ kind, service });
    }, [activity, intent, isAuthenticated, open, pathname, services]);

    return (
        <OrderFlowContext.Provider value={flow}>
            {children}
            {target && activity && (
                <OrderDialog organization={organization} activity={activity} target={target} onClose={() => setTarget(null)} />
            )}
            <AuthPromptModal
                isOpen={!!login}
                onClose={() => setLogin(null)}
                action={login ? t(`loginTo.${login.kind}`) : undefined}
                redirectPath={login ? `${pathname}?${INTENT}=${[login.kind, login.service?.id].filter(Boolean).join(':')}` : undefined}
            />
        </OrderFlowContext.Provider>
    );
}

/** Bloc placé en haut d'une fiche : ce qu'on peut faire ici sans se déplacer. */
export function OrderOnlinePanel({ onBrowseServices }: { onBrowseServices: () => void }) {
    const t = useTranslations('orders');
    const { activity, request } = useOrderFlow();
    if (!activity || activity.status === 'NONE') return null;

    if (activity.status === 'PAUSED') {
        return <p className="rounded-xl border bg-muted p-4 text-sm text-muted-foreground">{t('panel.paused')}</p>;
    }

    const offered = new Set(Object.values(activity.services));
    const canOrder = offered.has('ORDER');
    const canBook = offered.has('BOOKING') || activity.openBooking;
    const canQuote = activity.kinds.includes('QUOTE');
    if (!canOrder && !canBook && !canQuote) return null;

    return (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/20 bg-primary/5 p-5">
            <div className="min-w-0">
                <h2 className="font-semibold">{t('panel.title')}</h2>
                <p className="text-sm text-muted-foreground">{t('panel.text')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
                {canOrder && (
                    <Button onClick={onBrowseServices}>
                        <ShoppingBag className="mr-2 h-4 w-4" aria-hidden /> {t('panel.order')}
                    </Button>
                )}
                {canBook && (
                    <Button variant={canOrder ? 'outline' : 'default'} onClick={() => (activity.openBooking ? request('BOOKING') : onBrowseServices())}>
                        <CalendarCheck className="mr-2 h-4 w-4" aria-hidden />
                        {t(activity.openBooking && activity.template === 'RESTAURANT' ? 'panel.table' : 'panel.book')}
                    </Button>
                )}
                {canQuote && (
                    <Button variant={canOrder || canBook ? 'outline' : 'default'} onClick={() => request('QUOTE')}>
                        <FileText className="mr-2 h-4 w-4" aria-hidden /> {t('panel.quote')}
                    </Button>
                )}
            </div>
        </section>
    );
}
