import { expect, test } from '@playwright/test';

/** Chaque page publique s'ouvre sans erreur ni débordement, en français et en anglais, sur téléphone et en sombre. */
const PAGES = ['/', '/search', '/search?q=tresses', '/map', '/categories', '/promotions', '/business/salon-belle-etoile', '/about', '/contact', '/terms', '/login', '/register', '/forgot-password', '/developpeur', '/developpeur/docs', '/developpeur/pricing'];
const VIEWS = [
    { name: 'bureau, français', width: 1366, language: 'fr', scheme: 'light' },
    { name: 'téléphone, français', width: 360, language: 'fr', scheme: 'light' },
    { name: 'téléphone, anglais, sombre', width: 390, language: 'en', scheme: 'dark' },
] as const;

for (const view of VIEWS) {
    test(`les pages publiques tiennent : ${view.name}`, async ({ page, baseURL }) => {
        await page.setViewportSize({ width: view.width, height: 800 });
        await page.emulateMedia({ colorScheme: view.scheme });
        await page.context().addCookies([{ name: 'NEXT_LOCALE', value: view.language, url: baseURL! }]);
        const problems: string[] = [];
        let current = '';
        page.on('pageerror', (e) => problems.push(`${current} : ${e.message}`));
        // Le fond de carte vient d'Internet : on ne le télécharge pas, sa lenteur n'est pas une panne du site
        await page.route((url) => url.origin !== new URL(baseURL!).origin, (route) => route.abort());
        page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(baseURL!)) problems.push(`${current} : ${r.status()} ${r.url()}`); });
        page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(`${current} : ${m.text()}`); });

        for (const path of PAGES) {
            current = path;
            await page.goto(path);
            await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
            // L'espace développeur n'existe qu'en français
            await expect(page.locator('html')).toHaveAttribute('lang', path.startsWith('/developpeur') ? 'fr' : view.language);
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
            // Partir pendant un préchargement l'interrompt, et Next l'écrit dans la console
            await page.waitForLoadState('networkidle');
            if (overflow > 1) problems.push(`${path} : déborde de ${overflow} px`);
        }
        expect(problems).toEqual([]);
    });
}
