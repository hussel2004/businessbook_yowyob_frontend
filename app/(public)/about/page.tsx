import type { Metadata } from 'next';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { buttonVariants } from '@/components/ui/button-variants';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('about');
    return { title: t('title'), description: t('intro') };
}

const PARTS = ['customers', 'businesses', 'trust', 'yowyob'] as const;

/** Ce qu'est le site, pour qui, et ce que valent ses mentions de confiance. */
export default function AboutPage() {
    const t = useTranslations('about');
    return (
        <div className="container-wrapper max-w-3xl space-y-10 py-12">
            <header className="space-y-4">
                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{t('title')}</h1>
                <p className="text-lg text-muted-foreground">{t('intro')}</p>
            </header>
            {PARTS.map((part) => (
                <section key={part} className="space-y-2">
                    <h2 className="text-xl font-semibold">{t(`${part}.title`)}</h2>
                    <p className="leading-relaxed">{t(`${part}.text`)}</p>
                </section>
            ))}
            <div className="flex flex-wrap gap-3 border-t pt-8">
                <Link href="/search" className={buttonVariants()}>{t('explore')}</Link>
                <Link href="/contact" className={buttonVariants({ variant: 'outline' })}>{t('contact')}</Link>
            </div>
        </div>
    );
}
