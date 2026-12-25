import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AdPopup } from '@/components/features/ads/ad-popup';
import { AdSlot } from '@/components/features/ads/ad-slot';
import {
    BenchmarkSection,
    CategoriesSection,
    CTASection,
    FeaturedSection,
    HeroSection,
    PromotionsSection,
    StepsSection,
} from '@/components/features/home';
import { PublicFooter } from '@/components/layout/footers/public-footer';
import { PublicHeader } from '@/components/layout/headers/public-header';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('meta');
    return { title: t('home'), description: t('description') };
}

export default function HomePage() {
    return (
        <div className="flex min-h-screen flex-col">
            <PublicHeader />
            <main className="flex-1">
                <HeroSection />
                <AdSlot slot="HOME_HERO" className="container-wrapper pt-10" />
                <FeaturedSection />
                <CategoriesSection />
                <PromotionsSection />
                <AdSlot slot="HOME_SIDEBAR" className="container-wrapper" />
                <StepsSection />
                <BenchmarkSection />
                <CTASection />
            </main>
            <PublicFooter />
            <AdPopup />
        </div>
    );
}
