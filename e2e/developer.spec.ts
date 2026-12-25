import { expect, test } from '@playwright/test';
import { another, demo, fresh, newAccount, signIn } from './support';

/** Adresse publique de l'API, celle que les applications des développeurs appellent. */
const API = process.env.E2E_API ?? 'http://localhost:8081';
const CONSOLE = '/developpeur/console';

test('avec son compte du site, créer une application, sa clé, et appeler l’API', async ({ page }) => {
    const id = fresh();
    await newAccount(page, { email: `dev.${id}@essai.local`, firstName: 'Rodrigue', lastName: 'Essomba' });

    // Aucune deuxième connexion : la session du site ouvre la console
    await page.getByRole('link', { name: 'Espace développeur' }).click();
    await expect(page.getByRole('heading', { name: 'Pour quelle entreprise développez-vous ?' })).toBeVisible();
    await page.getByPlaceholder('ex. Techfast Technologies').fill(`Studio ${id}`);
    await page.getByRole('button', { name: 'Créer mon entreprise' }).click();
    await expect(page.getByRole('heading', { name: "Vue d'ensemble" })).toBeVisible();

    const menu = page.getByRole('navigation');
    await menu.getByRole('link', { name: 'Types métier' }).click();
    await page.getByRole('button', { name: 'Nouveau type' }).click();
    await page.getByLabel('Code (unique, majuscules)').fill(`PARKING-${id.toUpperCase()}`);
    await page.getByLabel('Nom', { exact: true }).fill('Parking');
    await page.locator('form button[type=submit]').click();
    await page.getByRole('link', { name: 'Parking' }).click();
    await page.getByRole('button', { name: 'Publier le type' }).click();
    await page.getByRole('button', { name: 'Nouvelle version' }).click();

    const said = page.getByRole('status');
    await expect(said.filter({ hasText: 'Nouvelle version créée' })).toBeVisible();
    await page.locator('#role-code').fill('GARDIEN');
    await page.locator('form', { has: page.locator('#role-code') }).locator('button[type=submit]').click();
    await expect(page.getByRole('listitem').filter({ hasText: 'GARDIEN' })).toBeVisible();
    const operation = page.locator('form', { has: page.locator('#op-nom') });
    const declare = async (name: string, triggeredBy: string) => {
        await operation.locator('#op-nom').fill(name);
        await operation.locator('select').first().selectOption(triggeredBy);
        await operation.locator('select').last().selectOption('EVALUER_REGLES');
        await operation.getByRole('button', { name: 'Ajouter à la séquence' }).click();
        await operation.locator('button[type=submit]').click();
        await expect(page.getByRole('listitem').filter({ hasText: name })).toContainText('EVALUER_REGLES');
    };
    await declare('fermeture', 'GARDIEN');
    await declare('entree', '');
    await page.getByRole('button', { name: 'Publier cette version' }).click();
    await expect(said.filter({ hasText: 'Version 1 publiée' })).toBeVisible();

    await menu.getByRole('link', { name: 'Applications' }).click();
    await page.getByRole('link', { name: 'Nouvelle application' }).first().click();
    await page.locator('select').first().selectOption({ index: 1 });
    await page.getByLabel("Nom de l'application").fill('Parking du Marché central');
    await page.getByRole('button', { name: "Créer l'application" }).click();
    await expect(page.getByRole('heading', { name: /Parking du Marché central/ })).toBeVisible();
    const application = page.url().split('/').pop()!;

    await page.getByRole('tab', { name: 'Clés API' }).click();
    await page.getByRole('button', { name: '+ Créer la clé' }).click();
    await expect(page.getByRole('heading', { name: /créée pour Parking du Marché central/ })).toBeVisible();
    await page.getByRole('button', { name: 'Révéler' }).first().click();
    const key = (await page.locator('code.select-all').first().innerText()).trim();
    const client = (await page.locator('pre').innerText()).match(/X-BC-Client-Id: ([0-9a-f-]{36})/)![1]!;

    // Ce que ferait le serveur du développeur
    const headers = { 'X-BC-Client-Id': client, 'X-BC-Api-Key': key };
    const me = await page.request.get(`${API}/v1/businesses/me`, { headers });
    expect(await me.json()).toMatchObject({ id: application, nom: 'Parking du Marché central' });
    const run = (name: string) => page.request.post(`${API}/v1/businesses/${application}/operations/${name}:execute`, {
        headers: { ...headers, 'Idempotency-Key': `${name}-${id}` }, data: { parametres: {} },
    });
    const first = await (await run('entree')).json();
    expect(first).toMatchObject({ statut: 'COMPLETEE' });
    // Le même envoi, répété : une seule exécution
    expect((await (await run('entree')).json()).traceId).toBe(first.traceId);
    // Celle-ci demande un gardien, et l'application n'a désigné personne
    expect(await (await run('fermeture')).json()).toMatchObject({ status: 403, violatedRule: 'ROLE_DECLENCHEUR_REQUIS' });
    expect((await page.request.get(`${API}/v1/businesses/me`, { headers: { ...headers, 'X-BC-Api-Key': 'fausse' } })).status()).toBe(401);

    // Chaque onglet de la fiche lit vraiment ses données
    await page.reload();
    for (const name of ['Configuration API', 'Profil', 'Acteurs', 'Règles', 'Paramètres', 'Opérations', 'Activité']) {
        await page.getByRole('tab', { name, exact: true }).click();
        await expect(page.getByRole('main').locator('.animate-pulse')).toHaveCount(0);
        await expect(page.getByRole('main').getByRole('alert'), `onglet ${name}`).toHaveCount(0);
        if (name === 'Opérations') await expect(page.getByRole('listitem').filter({ hasText: 'entree' })).toBeVisible();
    }

    await page.goto(CONSOLE);
    await expect(page.getByText('entree').first()).toBeVisible();
    await menu.getByRole('link', { name: 'Forfait et consommation' }).click();
    await expect(page.getByText(/4 requêtes consommées ce mois/)).toBeVisible();
});

test('revenir à la page demandée après connexion, puis fermer la session partout', async ({ page }) => {
    await page.goto(`${CONSOLE}/audit`);
    await expect(page).toHaveURL(/\/login\?redirect=/);
    await page.getByLabel('Adresse e-mail').fill(demo('proprietaire'));
    await page.getByLabel('Mot de passe', { exact: true }).fill('n’importe lequel');
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page.getByRole('heading', { name: 'Audit' })).toBeVisible();

    await page.getByRole('button', { name: 'Déconnexion' }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/dashboard');
    await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible();
    await expect(page.getByText(/session (a expiré|est terminée|expirée)/i)).toHaveCount(0);
});

test('passer à un forfait payant', async ({ page }) => {
    const id = fresh();
    await newAccount(page, { email: `payeur.${id}@essai.local`, firstName: 'Clarisse', lastName: 'Ngo' });
    await page.goto(`${CONSOLE}/enterprise`);
    await page.getByPlaceholder('ex. Techfast Technologies').fill(`Agence ${id}`);
    await page.getByRole('button', { name: 'Créer mon entreprise' }).click();
    await expect(page.getByRole('heading', { name: "Vue d'ensemble" })).toBeVisible();

    await page.goto('/developpeur/pricing');
    await page.getByRole('button', { name: 'Passer à Pro' }).click();
    const box = page.getByRole('dialog');
    await box.getByLabel('Numéro mobile money').fill('600000001');
    await box.getByRole('button', { name: /^Payer/ }).click();
    // Page du faux organisme de paiement : aucun argent ne circule
    await page.waitForURL(/paiement-factice/);
    await page.getByRole('button', { name: 'Le paiement réussit' }).click();
    await expect(page.getByText('Paiement accepté.')).toBeVisible();
    await page.goto(`${CONSOLE}/pricing`);
    await expect(page.getByText(/Paiement confirmé/)).toBeVisible({ timeout: 30_000 });
});

test('l’administration du site suit les développeurs, et peut en bloquer un', async ({ page, browser }) => {
    const id = fresh();
    const dev = await browser.newContext().then((context) => context.newPage());
    await newAccount(dev, { email: `bloque.${id}@essai.local`, firstName: 'Yannick', lastName: 'Biya' });
    await dev.goto(`${CONSOLE}/enterprise`);
    await expect(dev.getByRole('heading', { name: 'Pour quelle entreprise développez-vous ?' })).toBeVisible();

    await signIn(page, demo('admin'));
    await page.goto('/admin');
    await page.getByRole('link', { name: 'Développeurs et forfaits' }).click();
    await expect(page.getByRole('heading', { name: "Vue d'ensemble de la plateforme" })).toBeVisible();
    await page.getByLabel('Chercher un développeur').fill(`bloque.${id}`);
    await page.getByLabel('Chercher un développeur').press('Enter');
    await page.getByRole('link', { name: `bloque.${id}@essai.local` }).click();
    await page.getByRole('button', { name: 'Bloquer' }).click();
    await page.getByRole('button', { name: 'Bloquer' }).last().click();
    await expect(page.getByRole('button', { name: 'Débloquer' })).toBeVisible();

    await dev.goto(CONSOLE);
    await expect(dev.getByRole('heading', { name: 'Compte développeur bloqué' })).toBeVisible();
    // Le reste du site lui reste ouvert
    await dev.goto('/dashboard');
    await expect(dev.getByRole('heading', { name: /^Bonjour/ })).toBeVisible();
    await dev.context().close();
});

test('une personne sans droit ne voit pas l’administration du moteur', async ({ browser }) => {
    const visitor = await another(browser, demo('proprietaire'));
    await visitor.goto('/developpeur/admin');
    await expect(visitor.getByRole('heading', { name: "Page réservée à l'administration" })).toBeVisible();
    await visitor.context().close();
});
