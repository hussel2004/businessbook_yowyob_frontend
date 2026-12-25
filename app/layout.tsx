import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import { Providers } from './providers';
import './globals.css';

const inter = Inter({
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-inter',
    preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('meta');
    const title = t('home'), description = t('description');
    const image = '/og-image.jpg';
    return {
        metadataBase: process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL) : undefined,
        title: { default: title, template: '%s | BusinessBook' },
        description,
        openGraph: { type: 'website', siteName: 'BusinessBook', title, description, images: [{ url: image, width: 1200, height: 560 }] },
        twitter: { card: 'summary_large_image', title, description, images: [image] },
        manifest: '/manifest.json',
        appleWebApp: { capable: true, statusBarStyle: 'default', title: 'BusinessBook' },
        other: { 'mobile-web-app-capable': 'yes' },
    };
}

export const viewport: Viewport = {
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#ffffff' },
        { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
    ],
    width: 'device-width',
    initialScale: 1,
};

export default async function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const locale = await getLocale();
    const messages = await getMessages();
    const t = await getTranslations('nav');

    return (
        <html lang={locale} suppressHydrationWarning>
            <body className={`${inter.variable} font-sans antialiased`}>
                <NextIntlClientProvider locale={locale} messages={messages}>
                    <Providers>
                        <a
                            href="#main-content"
                            className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-white focus:rounded-md"
                        >
                            {t('skipToContent')}
                        </a>

                        <div id="main-content" className="min-h-screen flex flex-col">
                            {children}
                        </div>
                    </Providers>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
