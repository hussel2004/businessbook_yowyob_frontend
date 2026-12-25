'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import { useRegisterBusinessLink } from './use-register-business-link';

const BENEFITS = ['page', 'requests', 'reviews', 'statistics'] as const;

/** Invitation aux entreprises, en bas de l'accueil. */
export function CTASection() {
    const t = useTranslations('home.cta');
    const registerLink = useRegisterBusinessLink();

    return (
        <section className="container-wrapper py-10 md:py-14">
            <div className="grid gap-8 rounded-2xl bg-primary-700 p-8 text-white md:p-12 lg:grid-cols-2 lg:items-center">
                <div className="space-y-4">
                    <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{t('title')}</h2>
                    <p className="text-white/90">{t('text')}</p>
                    <div className="flex flex-wrap gap-3 pt-2">
                        <Link href={registerLink} className={cn(buttonVariants({ size: 'lg' }), 'bg-white text-primary-700 hover:bg-white/90')}>{t('register')}</Link>
                        <Link href="/about" className={cn(buttonVariants({ size: 'lg' }), 'border border-white/40 bg-transparent text-white hover:bg-white/10')}>{t('learnMore')}</Link>
                    </div>
                </div>
                <ul className="space-y-3">
                    {BENEFITS.map((benefit) => (
                        <li key={benefit} className="flex gap-3"><Check className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> {t(`benefit.${benefit}`)}</li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
