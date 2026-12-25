'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { OrderTicket } from '@/components/features/orders/order-ticket';
import { SearchBox } from '@/components/features/search/search-box';
import { getCategories } from '@/lib/api/public';
import type { Order } from '@/types/order';
import { useRegisterBusinessLink } from './use-register-business-link';

/** Bon d'exemple, annoncé comme tel : il montre ce qu'on reçoit après une demande. */
const EXAMPLE: Order = {
    id: '', reference: 'K7M2QP', viewer: 'CUSTOMER', kind: 'ORDER', status: 'ACCEPTED', actions: [],
    organizationId: '', organizationName: 'Chez Mado', organizationSlug: '', organizationLogoUrl: null, agencyId: null, agencyName: 'Bonapriso',
    serviceId: null, serviceName: 'Poulet DG', durationMinutes: null, quantity: 2, unitPrice: 4500, amountBeforeDiscount: null, discountPercent: null,
    amount: 9000, currency: 'XAF', slotStart: null, slotEnd: null, customerName: '', customerPhone: '', note: null, businessMessage: null,
    cancelledBy: null, notes: [], sentToKernel: false, createdAt: '', updatedAt: '',
};

export function HeroSection() {
    const t = useTranslations('home.hero');
    const router = useRouter();
    const registerLink = useRegisterBusinessLink();
    const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: getCategories });
    const largest = [...categories].sort((a, b) => b.organizationCount - a.organizationCount).slice(0, 4);

    const search = ({ q, city }: { q?: string; city?: string }) => {
        const query = new URLSearchParams({ ...(q && { q }), ...(city && { city }) }).toString();
        router.push(query ? `/search?${query}` : '/search');
    };

    return (
        <section className="border-b bg-muted/40">
            <div className="container-wrapper grid items-center gap-12 py-12 md:py-20 lg:grid-cols-[minmax(0,1fr)_21rem]">
                <div className="space-y-6">
                    <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight md:text-5xl">{t('title')}</h1>
                    <p className="max-w-2xl text-lg text-muted-foreground">{t('text')}</p>
                    <SearchBox onSearch={search} />
                    {largest.length > 0 && (
                        <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                            <span className="text-muted-foreground">{t('browse')}</span>
                            {largest.map((category) => (
                                <Link key={category.id} href={`/search?category=${category.slug}`} className="font-medium text-primary hover:underline">{category.name}</Link>
                            ))}
                        </p>
                    )}
                    <p className="text-sm text-muted-foreground">
                        {t('haveBusiness')} <Link href={registerLink} className="font-medium text-primary hover:underline">{t('registerBusiness')}</Link>
                    </p>
                </div>
                <figure className="hidden space-y-4 lg:block">
                    <OrderTicket order={EXAMPLE} className="-rotate-2" />
                    <figcaption className="text-sm text-muted-foreground"><strong className="font-semibold text-foreground">{t('example')}</strong> {t('exampleText')}</figcaption>
                </figure>
            </div>
        </section>
    );
}
