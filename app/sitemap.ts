import type { MetadataRoute } from 'next';

const ROUTES = ['', '/search', '/map', '/categories', '/promotions', '/about', '/contact', '/terms', '/privacy', '/cookies'];

export default function sitemap(): MetadataRoute.Sitemap {
    const site = process.env.NEXT_PUBLIC_APP_URL || 'https://businessbook.cm';
    return ROUTES.map((route) => ({ url: `${site}${route}`, changeFrequency: 'daily', priority: route === '' ? 1 : 0.8 }));
}
