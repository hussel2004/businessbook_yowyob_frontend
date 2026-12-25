import { expect, test } from '@playwright/test';
import { another, demo, fresh, signIn } from './support';

const SALON = '/organizations/salon-belle-etoile';

test('écrire à une entreprise et lire sa réponse', async ({ page, browser }) => {
    const subject = `Question ${fresh()}`;
    await signIn(page, demo('cliente2'));
    await page.goto('/business/salon-belle-etoile');
    await page.getByRole('button', { name: 'Écrire' }).first().click();
    const form = page.getByRole('dialog');
    await form.getByLabel('Sujet').fill(subject);
    await form.getByLabel('Message', { exact: true }).fill('Coiffez-vous les enfants de trois ans ?');
    await form.getByRole('button', { name: 'Envoyer le message' }).click();
    await expect(form.getByRole('heading', { name: 'Message envoyé' })).toBeVisible();

    // Un membre de l'équipe répond, pas seulement le propriétaire
    const staff = await another(browser, demo('employe'));
    await staff.goto(`${SALON}/inquiries`);
    await staff.getByText(subject).first().click();
    await staff.locator('#message-reply').fill('Oui, le mercredi matin.');
    await staff.getByRole('button', { name: 'Envoyer la réponse' }).click();
    await expect(staff.getByText('Réponse envoyée.')).toBeVisible();

    await page.goto('/inquiries');
    await page.getByText(subject).first().click();
    await expect(page.getByText('Oui, le mercredi matin.').first()).toBeVisible();
    await staff.context().close();
});

test('un employé traite les demandes mais ne modifie ni la fiche ni l’équipe', async ({ page }) => {
    await signIn(page, demo('employe'));
    await page.goto(SALON);
    const menu = page.getByRole('navigation').first();
    await expect(menu.getByRole('link', { name: /Demandes reçues/ })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Informations' })).toHaveCount(0);
    await page.goto(`${SALON}/edit`);
    await expect(page.getByRole('heading', { name: 'Page réservée aux responsables' })).toBeVisible();
    await page.goto(`${SALON}/team`);
    await expect(page.getByRole('button', { name: 'Inviter une personne' })).toHaveCount(0);
});

test('inviter une personne, qui rejoint l’équipe puis en est retirée', async ({ page, browser }) => {
    await signIn(page, demo('proprietaire'));
    await page.goto(`${SALON}/team`);
    await page.getByRole('button', { name: 'Inviter une personne' }).click();
    await page.locator('#invite-email').fill(demo('client2'));
    await page.locator('#invite-role').selectOption({ label: 'Responsable' });
    await page.getByRole('dialog').getByRole('button').last().click();
    await expect(page.getByText('Invitation envoyée.')).toBeVisible();

    const guest = await another(browser, demo('client2'));
    await guest.getByRole('button', { name: 'Rejoindre' }).click();
    await expect(guest.getByText("Vous faites maintenant partie de l'équipe.")).toBeVisible();
    await guest.goto(`${SALON}/edit`);
    await expect(guest.getByLabel("Nom de l'entreprise")).toHaveValue('Salon Belle Étoile');

    await page.reload();
    await page.getByRole('button', { name: 'Retirer Steve Nana de l\'équipe' }).click();
    await page.getByRole('dialog').getByRole('button', { name: "Retirer de l'équipe" }).click();
    await expect(page.getByText("Personne retirée de l'équipe.")).toBeVisible();
    await guest.goto(`${SALON}/edit`);
    await expect(guest.getByLabel("Nom de l'entreprise")).toHaveCount(0);
    await guest.context().close();
});

test('l’administration suspend une entreprise, qui disparaît puis revient', async ({ page, browser }) => {
    const visitor = await (await browser.newContext()).newPage();
    await signIn(page, demo('admin'));
    await page.goto('/admin/organizations');
    const row = page.getByRole('listitem').filter({ hasText: 'Auto-école La Priorité' });
    await row.getByRole('button', { name: 'Actions' }).click();
    await row.getByRole('button', { name: 'Suspendre' }).click();
    const form = page.getByRole('dialog');
    await form.locator('#reason').fill('Agrément à renouveler.');
    await form.getByRole('button', { name: 'Suspendre' }).click();
    await expect(page.getByText('Entreprise suspendue.')).toBeVisible();
    await visitor.goto('/search?q=auto-école');
    await expect(visitor.getByText('Auto-école La Priorité')).toHaveCount(0);

    await row.getByRole('button', { name: 'Actions' }).click();
    await row.getByRole('button', { name: 'Réactiver' }).click();
    await expect(page.getByText('Entreprise réactivée.')).toBeVisible();
    await visitor.goto('/business/auto-ecole-la-priorite');
    await expect(visitor.getByRole('heading', { name: 'Auto-école La Priorité' })).toBeVisible();
    await visitor.context().close();
});

test('une page d’administration reste fermée aux autres comptes', async ({ page }) => {
    await signIn(page, demo('client'));
    await page.goto('/admin/users');
    await expect(page.getByText("Page réservée à l'administration")).toBeVisible();
    await expect(page.getByText('proprietaire@demo.local')).toHaveCount(0);
});
