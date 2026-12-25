import { expect, test } from '@playwright/test';
import { fresh, lastLink, newAccount, PASSWORD, register, signIn } from './support';

test('créer un compte, confirmer son adresse, se connecter et se déconnecter', async ({ page }) => {
    const email = `awa.${fresh()}@essai.local`;
    await register(page, { email, firstName: 'Awa', lastName: 'Essai' });

    // Tant que le lien n'est pas ouvert, la connexion est refusée et dit pourquoi
    await page.goto('/login');
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page.getByText("Votre adresse n'est pas encore confirmée")).toBeVisible();

    const link = await lastLink(page, email);
    await page.goto(link);
    await expect(page.getByRole('heading', { name: 'Adresse confirmée' })).toBeVisible();
    await signIn(page, email);
    await expect(page.getByRole('heading', { name: 'Bonjour Awa' })).toBeVisible();

    await page.getByRole('button', { name: 'Déconnexion' }).click();
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);

    // Le lien ne sert qu'une fois
    await page.goto(link);
    await expect(page.getByRole('heading', { name: "Ce lien n'est plus valable" })).toBeVisible();
});

test('mot de passe oublié : le nouveau ouvre le compte, l’ancien non', async ({ page }) => {
    const email = `paul.${fresh()}@essai.local`;
    await newAccount(page, { email, firstName: 'Paul', lastName: 'Essai' });
    await page.getByRole('button', { name: 'Déconnexion' }).click();

    await page.goto('/forgot-password');
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByRole('button', { name: 'Envoyer le lien' }).click();
    await expect(page.getByRole('heading', { name: 'Regardez vos e-mails' })).toBeVisible();

    await page.goto(await lastLink(page, email));
    await page.locator('#password').fill('Un-Autre-2027!');
    await page.getByRole('button', { name: 'Enregistrer le mot de passe' }).click();
    await expect(page.getByRole('heading', { name: 'Mot de passe enregistré' })).toBeVisible();

    await page.goto('/login');
    await page.getByLabel('Adresse e-mail').fill(email);
    await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page.getByText('Adresse e-mail ou mot de passe incorrect.')).toBeVisible();
    await signIn(page, email, 'Un-Autre-2027!');
});

test('une page privée demandée sans session ramène au bon endroit après connexion', async ({ page }) => {
    await page.goto('/orders');
    await expect(page).toHaveURL(/\/login/);
    await page.getByLabel('Adresse e-mail').fill('cliente@demo.local');
    await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page).toHaveURL(/\/orders/);
    await expect(page.getByRole('heading', { name: 'Mes demandes' })).toBeVisible();
});
