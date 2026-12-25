import { expect, test, type Page } from '@playwright/test';
import { another, demo, fresh, newAccount } from './support';

/**
 * Toute la vie d'une entreprise : inscription, ouverture de la vente en ligne, commande,
 * réservation, devis, avis. Les étapes se suivent sur la même entreprise.
 */
test.describe.configure({ mode: 'serial' });

const id = fresh();
const business = `Atelier ${id}`;
let owner: Page;
let customer: Page;
let publicPage = '';
let space = '';

/** Le petit message qui confirme une action. */
const said = (page: Page, text: string) => expect(page.getByRole('status').filter({ hasText: text }).first()).toBeVisible();
const dialog = (page: Page) => page.getByRole('dialog');
const card = (page: Page, service: string) => page.locator('main').getByRole('listitem').or(page.locator('main article')).filter({ hasText: service }).last();

async function addService(service: { name: string; price?: string; type?: string; minutes?: string }) {
    await owner.getByRole('button', { name: 'Ajouter un service' }).first().click();
    const form = dialog(owner);
    await form.getByLabel('Nom du service').fill(service.name);
    await form.locator('#service-price-type').selectOption({ label: service.type ?? 'Prix fixe' });
    if (service.price) await form.locator('#service-min').fill(service.price);
    if (service.minutes) await form.locator('#service-duration').fill(service.minutes);
    await form.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(form).toBeHidden();
    await expect(owner.getByText(service.name)).toBeVisible();
}

async function openRequest(page: Page, path: string, text: string) {
    await page.goto(path);
    await page.getByRole('link').or(page.getByRole('button')).filter({ hasText: text }).first().click();
}

test.beforeAll(async ({ browser }) => {
    owner = await (await browser.newContext()).newPage();
    await newAccount(owner, { email: `kamga.${id}@essai.local`, firstName: 'Kamga', lastName: 'Essai', business: true });
    customer = await another(browser, demo('client'));
});

test('inscrire une entreprise', async () => {
    await owner.goto('/organizations/create');
    await owner.getByLabel("Nom de l'entreprise").fill(business);
    await owner.locator('#org-category').selectOption({ index: 1 });
    await owner.getByRole('button', { name: 'Inscrire mon entreprise' }).click();
    await owner.waitForURL(/\/organizations\/(?!create)[^/]+$/);
    space = new URL(owner.url()).pathname;
    publicPage = `/business/${space.split('/').pop()}`;
    await expect(owner.getByRole('heading', { name: business })).toBeVisible();
});

test('ajouter des services et ouvrir la vente en ligne', async () => {
    await owner.goto(`${space}/services`);
    await addService({ name: 'Clé copiée', price: '1500' });
    await addService({ name: 'Visite conseil', price: '5000', minutes: '60' });
    await addService({ name: 'Portail sur mesure', type: 'Sur devis' });

    await owner.goto(`${space}/activity`);
    // Le modèle « Autre » accepte commandes, réservations et devis
    await owner.getByRole('radio').last().click();
    await owner.getByRole('button', { name: 'Commencer à vendre en ligne' }).click();
    await expect(owner.getByText('Vos clients peuvent envoyer des demandes')).toBeVisible();
});

test('commander, accepter, terminer, puis donner un avis vérifié', async () => {
    await customer.goto(publicPage);
    await card(customer, 'Clé copiée').getByRole('button', { name: 'Commander' }).click();
    const form = dialog(customer);
    await form.getByRole('button', { name: 'Augmenter' }).click();
    await form.getByLabel('Votre téléphone').fill('+237 6 99 00 11 22');
    await expect(form.getByText(/3\s?000\s?FCFA/)).toBeVisible();
    await form.getByRole('button', { name: 'Envoyer la commande' }).click();
    await expect(form.getByRole('heading', { name: 'Demande envoyée' })).toBeVisible();
    await expect(form.getByText(/3\s?000\s?FCFA/)).toBeVisible();
    await form.getByRole('link', { name: 'Suivre ma demande' }).click();
    await expect(customer.getByText("n'a pas encore répondu").first()).toBeVisible();

    await openRequest(owner, `${space}/orders`, 'Clé copiée');
    await owner.getByRole('button', { name: 'Accepter', exact: true }).click();
    await said(owner, 'Demande acceptée. Le client est prévenu.');
    await owner.getByRole('button', { name: 'Marquer comme terminée' }).click();
    await said(owner, 'Demande terminée.');
    // Le kernel refuse la vente au nom d'une application : l'écran doit le dire
    await expect(owner.getByText("Le système Yowyob ne l'a pas encore enregistrée")).toBeVisible();

    await customer.reload();
    await customer.getByRole('link', { name: 'Donner mon avis' }).click();
    await customer.getByRole('button', { name: 'Donner mon avis' }).click();
    const review = dialog(customer);
    await review.getByRole('button', { name: '5 étoiles sur 5' }).click();
    await review.getByLabel('Titre').fill('Rapide');
    await review.getByLabel('Votre avis').fill('Ma clé était prête en dix minutes.');
    await review.getByRole('button', { name: 'Publier mon avis' }).click();
    await expect(customer.getByText('Ma clé était prête en dix minutes.')).toBeVisible();
    await expect(customer.getByText('Client vérifié')).toBeVisible();

    await owner.goto(`${space}/reviews`);
    await owner.getByRole('button', { name: 'Répondre' }).click();
    await owner.getByRole('textbox').last().fill('Merci, à bientôt.');
    await owner.getByRole('button', { name: 'Publier ma réponse' }).click();
    await said(owner, 'Réponse publiée.');
    await customer.reload();
    await expect(customer.getByText('Merci, à bientôt.')).toBeVisible();
});

test('réserver une heure, que l’entreprise confirme', async () => {
    await customer.goto(publicPage);
    await card(customer, 'Visite conseil').getByRole('button', { name: 'Réserver' }).click();
    const form = dialog(customer);
    await form.getByLabel('Votre téléphone').fill('+237 6 99 00 11 22');
    const hour = form.getByRole('button', { name: /^\d{2}:\d{2}$/ }).and(form.locator(':enabled')).first();
    await hour.click();
    await form.getByRole('button', { name: /^Réserver / }).click();
    await expect(form.getByRole('heading', { name: 'Demande envoyée' })).toBeVisible();

    await openRequest(owner, `${space}/orders`, 'Visite conseil');
    await owner.getByRole('button', { name: 'Confirmer la réservation' }).click();
    await said(owner, 'Demande acceptée. Le client est prévenu.');
    await openRequest(customer, '/orders', business);
    await expect(customer.getByText('Confirmée').first()).toBeVisible();
});

test('demander un devis, le recevoir et l’accepter', async () => {
    await customer.goto(publicPage);
    await card(customer, 'Portail sur mesure').getByRole('button', { name: 'Demander un devis' }).click();
    const form = dialog(customer);
    await form.getByRole('button', { name: 'Envoyer la demande' }).click();
    await expect(form.getByText('Décrivez votre besoin pour recevoir un devis.')).toBeVisible();
    await form.getByLabel('De quoi avez-vous besoin ?').fill('Un portail de 3 mètres, à Bastos.');
    await form.getByLabel('Votre téléphone').fill('+237 6 99 00 11 22');
    await form.getByRole('button', { name: 'Envoyer la demande' }).click();
    await expect(form.getByRole('heading', { name: 'Demande envoyée' })).toBeVisible();

    await openRequest(owner, `${space}/orders`, 'Portail sur mesure');
    await expect(owner.getByText('Un portail de 3 mètres, à Bastos.')).toBeVisible();
    await owner.getByLabel('Votre prix').fill('250000');
    await owner.getByRole('button', { name: 'Envoyer le devis' }).click();
    await said(owner, 'Devis envoyé au client.');

    await openRequest(customer, '/orders', 'Portail sur mesure');
    await customer.getByRole('button', { name: /^Accepter le devis de 250/ }).click();
    await said(customer, "Devis accepté. L'entreprise est prévenue.");
});

test('refuser demande un motif, que la personne lit', async () => {
    await customer.goto(publicPage);
    await card(customer, 'Clé copiée').getByRole('button', { name: 'Commander' }).click();
    const form = dialog(customer);
    await form.getByLabel('Votre téléphone').fill('+237 6 99 00 11 22');
    await form.getByRole('button', { name: 'Envoyer la commande' }).click();
    await form.getByRole('link', { name: 'Suivre ma demande' }).click();
    await expect(customer.getByText("n'a pas encore répondu").first()).toBeVisible();

    await openRequest(owner, `${space}/orders`, 'Clé copiée');
    await owner.getByRole('button', { name: 'Refuser', exact: true }).click();
    await expect(owner.getByText('Expliquez au client pourquoi vous ne pouvez pas donner suite.')).toBeVisible();
    await owner.getByLabel('Message au client').fill('Machine en panne cette semaine.');
    await owner.getByRole('button', { name: 'Refuser', exact: true }).click();
    await said(owner, 'Demande refusée. Le client est prévenu.');
    await customer.reload();
    await expect(customer.getByText('Machine en panne cette semaine.')).toBeVisible();
});

test('mettre en pause retire les boutons de la fiche', async () => {
    await owner.goto(`${space}/activity`);
    await owner.getByRole('button', { name: 'Mettre en pause' }).click();
    await said(owner, 'Vente en ligne mise en pause.');
    await customer.goto(publicPage);
    await expect(customer.getByText('ne prend pas de nouvelles demandes en ligne')).toBeVisible();
    await expect(customer.getByRole('button', { name: 'Commander' })).toHaveCount(0);
    await owner.getByRole('button', { name: 'Reprendre' }).click();
    await said(owner, 'Vente en ligne rouverte.');
});

test('acheter la mise en avant : le paiement se confirme au retour sur le site', async () => {
    await owner.goto(`${space}/boost`);
    await owner.getByRole('button', { name: 'Choisir 1 mois' }).click();
    const form = dialog(owner);
    await form.getByLabel('Numéro Mobile Money').fill('699001122');
    await form.getByRole('button', { name: /^Payer/ }).click();
    const open = form.getByRole('link', { name: 'Ouvrir la page de paiement' });
    const refused = owner.getByRole('status').filter({ hasText: /paiement/i });
    await expect(open.or(refused).first()).toBeVisible();
    test.skip(!(await open.isVisible()), 'Le faux kernel tourne sans --paiement-factice');
    const [payment] = await Promise.all([owner.waitForEvent('popup'), open.click()]);
    await payment.getByRole('button', { name: 'Le paiement réussit' }).click();
    await payment.close();
    await expect(owner.getByText(/Votre entreprise est mise en avant jusqu'au/)).toBeVisible({ timeout: 30_000 });
});
