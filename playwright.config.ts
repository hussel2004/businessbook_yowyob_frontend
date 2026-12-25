import { defineConfig } from '@playwright/test';

/**
 * Parcours complets dans un vrai navigateur, sur la plateforme lancée en local
 * (site, les deux backends et le faux kernel). Voir docs/02-tests.md.
 */
export default defineConfig({
    testDir: './e2e',
    outputDir: './test-results',
    workers: 1,
    timeout: 90_000,
    expect: { timeout: 15_000 },
    forbidOnly: !!process.env.CI,
    reporter: 'list',
    use: {
        baseURL: process.env.E2E_SITE ?? 'http://localhost:3000',
        // Un navigateur déjà installé : rien à télécharger. Ailleurs : E2E_BROWSER=chrome
        channel: process.env.E2E_BROWSER ?? 'msedge',
        locale: 'fr-FR',
        timezoneId: 'Africa/Douala',
        viewport: { width: 1366, height: 820 },
        screenshot: 'only-on-failure',
        trace: 'retain-on-failure',
    },
});
