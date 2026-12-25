const withNextIntl = require('next-intl/plugin')('./i18n/request.ts');

// 127.0.0.1 et non localhost, qui désigne deux adresses : si le programme n'écoute que sur l'une, des requêtes échouent sur une machine chargée
const backendUrl = process.env.BACKEND_URL || 'http://127.0.0.1:8080';
const consoleUrl = process.env.CONSOLE_URL || 'http://127.0.0.1:3001';

const withPWA = require('@ducanh2912/next-pwa').default({
    dest: 'public',
    disable: process.env.NODE_ENV === 'development',
    // Seule la page « hors ligne » est téléchargée d'avance, le reste à l'usage : sur un téléphone, chaque mégaoctet se paie
    publicExcludes: ['!**/*'],
    extendDefaultRuntimeCaching: true,
    workboxOptions: {
        exclude: [/./],
        runtimeCaching: [
            {
                // Commandes, messages, comptes : jamais gardés dans le navigateur, où la personne suivante les retrouverait
                urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/(api|developpeur\/moteur)\//.test(url.pathname),
                handler: 'NetworkOnly',
                method: 'GET',
                options: { cacheName: 'apis' },
            },
        ],
    },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,

    // Version autonome, celle de l'image Docker
    output: 'standalone',

    // L'optimiseur d'images exigerait « sharp » dans la version autonome ; les images du site sont déjà légères
    images: { unoptimized: true },

    async headers() {
        return [
            {
                source: '/:path*',
                headers: [
                    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                ],
            },
        ];
    },

    async rewrites() {
        return [
            { source: '/api/:path*', destination: `${backendUrl}/api/:path*` },
            { source: '/uploads/:path*', destination: `${backendUrl}/uploads/:path*` },
            // Espace développeur : un autre programme (business-core/frontend), servi sous la même adresse
            { source: '/developpeur/:path*', destination: `${consoleUrl}/developpeur/:path*` },
        ];
    },
};

module.exports = withNextIntl(withPWA(nextConfig));
