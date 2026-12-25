import { expect, type Browser, type Page } from '@playwright/test';

/** Boîte aux lettres du faux kernel : aucun e-mail ne quitte le PC. */
const MAILBOX = process.env.E2E_MAILBOX ?? 'http://localhost:8089/emails';

export const PASSWORD = 'Parcours-2026!';
/** Comptes de démonstration : n'importe quel mot de passe convient. */
export const demo = (name: string) => `${name}@demo.local`;
/** Une valeur neuve à chaque lancement : les essais ne se gênent pas. */
export const fresh = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

export async function signIn(page: Page, email: string, password = PASSWORD) {
    await page.goto('/login');
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page.getByRole('heading', { name: /^Bonjour|^Tableau de bord/ })).toBeVisible();
}

/** Ouvre une deuxième personne dans son propre navigateur. */
export async function another(browser: Browser, email: string) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await signIn(page, email);
    return page;
}

/** Le dernier lien reçu à cette adresse. */
export async function lastLink(page: Page, email: string): Promise<string> {
    const html = await (await page.request.get(MAILBOX)).text();
    const letter = html.split('<li>').find((part) => part.includes(email) && part.includes('href="'));
    const link = letter?.match(/href="([^"]+)"/)?.[1];
    if (!link) throw new Error(`Aucun lien reçu pour ${email}`);
    return link.replace(/&amp;/g, '&');
}

export async function register(page: Page, account: { email: string; firstName: string; lastName: string; business?: boolean }) {
    await page.goto('/register');
    await page.getByRole('radio', { name: account.business ? /Faire connaître mon entreprise/ : /Trouver et commander/ }).check();
    await page.getByLabel('Prénom').fill(account.firstName);
    await page.getByLabel('Nom', { exact: true }).fill(account.lastName);
    await page.locator('#username').fill(account.email.split('@')[0]!);
    await page.getByLabel('Adresse e-mail').fill(account.email);
    await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Créer un compte' }).click();
    await expect(page.getByRole('heading', { name: 'Confirmez votre adresse' })).toBeVisible();
}

/** Inscription complète : formulaire, lien reçu, connexion. */
export async function newAccount(page: Page, account: { email: string; firstName: string; lastName: string; business?: boolean }) {
    await register(page, account);
    await page.goto(await lastLink(page, account.email));
    await expect(page.getByRole('heading', { name: 'Adresse confirmée' })).toBeVisible();
    await signIn(page, account.email);
}
