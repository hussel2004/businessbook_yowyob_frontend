/** Commander, réserver, demander un devis, et la réponse de l'entreprise. */
import { fireEvent, screen, waitFor, within } from '@testing-library/react';

import { OrderDetails } from '@/components/features/orders/order-details';
import { OrderFlowProvider, OrderOnlinePanel, useOrderFlow } from '@/components/features/orders/order-flow';
import type { PublicActivity } from '@/types/activity';
import type { Order } from '@/types/order';
import type { Service } from '@/types/organization';
import { refuse, sent, serve, show, signIn } from '@/test/support';

const shop = { id: 'o1', longName: 'Salon Belle Étoile' };
const oil = { id: 's1', name: 'Huile de coco', priceType: 'fixed', priceMin: 3000, currency: 'XAF' } as Service;
const cut = { id: 's2', name: 'Coupe homme', priceType: 'fixed', priceMin: 2000, currency: 'XAF', durationMinutes: 30 } as Service;
const activity: PublicActivity = {
    status: 'ACTIVE', template: 'BEAUTE', kinds: ['ORDER', 'BOOKING', 'QUOTE'], openBooking: false,
    openDays: [1, 2, 3, 4, 5, 6, 7], services: { s1: 'ORDER', s2: 'BOOKING' }, timeZone: 'Africa/Douala',
};
const order = (plus: Partial<Order> = {}): Order => ({
    id: 'd1', reference: 'AB12CD', viewer: 'CUSTOMER', kind: 'ORDER', status: 'PENDING', actions: ['CANCEL'],
    organizationId: 'o1', organizationName: 'Salon Belle Étoile', organizationSlug: 'salon-belle-etoile', organizationLogoUrl: null,
    agencyId: null, agencyName: null, serviceId: 's1', serviceName: 'Huile de coco', durationMinutes: null, quantity: 2,
    unitPrice: 3000, amountBeforeDiscount: null, discountPercent: null, amount: 6000, currency: 'XAF', slotStart: null, slotEnd: null,
    customerName: 'Awa Ndiaye', customerPhone: '+237 600 00 00 51', note: null, businessMessage: null, cancelledBy: null, notes: [],
    sentToKernel: false, createdAt: '2026-12-26T10:00:00Z', updatedAt: '2026-12-26T10:00:00Z', ...plus,
});
/** Dans la fenêtre ouverte s'il y en a une, comme à l'écran */
const press = (name: string | RegExp) => fireEvent.click(within(screen.queryByRole('dialog') ?? document.body).getByRole('button', { name }));
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
/** « 6 000 FCFA » : l'espace des milliers est insécable, et sa forme change selon les versions */
const money = (text: string) => new RegExp(text.replace(/ /g, '\\s'));

function Services() {
    const { kindOf, request } = useOrderFlow();
    return <>{[oil, cut].map((s) => kindOf(s.id) && <button key={s.id} onClick={() => request(kindOf(s.id)!, s)}>{s.name}</button>)}</>;
}
const open = (address = '/business/salon-belle-etoile') => show(
    <OrderFlowProvider organization={shop} services={[oil, cut]}><OrderOnlinePanel onBrowseServices={() => { }} /><Services /></OrderFlowProvider>, address);
const routes = { 'GET /organizations/o1/activity': activity, 'GET /organizations/o1/agencies': [] };

describe('faire une demande', () => {
    it('demande de se connecter, puis reprend où l’on en était', async () => {
        serve(routes);
        const { unmount } = open();
        fireEvent.click(await screen.findByRole('button', { name: 'Huile de coco' }));
        expect(await screen.findByText(/Pour commander, connectez-vous/)).toBeInTheDocument();
        press('Se connecter');
        const back = new URLSearchParams(window.location.search).get('redirect')!;
        expect(back).toBe('/business/salon-belle-etoile?demande=ORDER:s1');
        unmount();

        signIn();
        open(back);
        expect(await screen.findByRole('dialog', { name: 'Commander' })).toBeInTheDocument();
        expect(window.location.search).toBe('');
    });

    it('envoie la commande au prix affiché et donne le bon', async () => {
        const received = serve({ ...routes, 'POST /organizations/o1/orders': order() });
        signIn();
        open();
        fireEvent.click(await screen.findByRole('button', { name: 'Huile de coco' }));
        expect(screen.getByLabelText('Votre nom')).toHaveValue('Awa Ndiaye');
        press('Augmenter');
        expect(screen.getByText(money('6 000 FCFA'))).toBeInTheDocument();
        press('Envoyer la commande');
        expect(await screen.findByText(/Indiquez un numéro complet/)).toBeInTheDocument();
        type('Votre téléphone', '+237 600 00 00 51');
        press('Envoyer la commande');

        expect(await screen.findByRole('dialog', { name: 'Demande envoyée' })).toHaveTextContent('AB12CD');
        expect(screen.getByRole('link', { name: 'Suivre ma demande' })).toHaveAttribute('href', '/orders?order=d1');
        expect(sent(received, 'POST', '/organizations/o1/orders')[0]!.body).toEqual({
            id: expect.any(String), kind: 'ORDER', serviceId: 's1', quantity: 2, expectedPrice: 3000, customerName: 'Awa Ndiaye', customerPhone: '+237 600 00 00 51',
        });
        expect(localStorage.getItem('bb-contact-phone')).toBe('+237 600 00 00 51');
    });

    it('réessayer après une panne ne double pas la demande', async () => {
        let answer: unknown = refuse(503);
        const received = serve({ ...routes, 'POST /organizations/o1/orders': () => answer });
        signIn();
        open();
        fireEvent.click(await screen.findByRole('button', { name: 'Huile de coco' }));
        type('Votre téléphone', '699001122');
        press('Envoyer la commande');
        expect(await screen.findByText(/momentanément indisponible/)).toBeInTheDocument();
        answer = order({ status: 'PROCESSING', actions: [] });
        press('Envoyer la commande');
        expect(await screen.findByRole('dialog', { name: 'Demande enregistrée' })).toHaveTextContent('Nous la renverrons automatiquement');
        const [first, second] = sent(received, 'POST', '/organizations/o1/orders');
        expect(second!.body.id).toBe(first!.body.id);
    });

    it('réserve une heure libre, et en propose une autre si elle vient d’être prise', async () => {
        const slot = (time: string, freePlaces: number) => ({ start: `2027-01-04T${time}+01:00`, end: `2027-01-04T${time}+01:00`, freePlaces });
        let answer: unknown = refuse(409, { error: 'CRENEAU_COMPLET', message: 'Ce créneau vient d’être pris.' });
        const received = serve({ ...routes, 'GET /organizations/o1/slots': [slot('09:00', 1), slot('09:30', 0), slot('15:00', 2)], 'POST /organizations/o1/orders': () => answer });
        signIn();
        open();
        fireEvent.click(await screen.findByRole('button', { name: 'Coupe homme' }));
        type('Votre téléphone', '699001122');
        press('Réserver');
        expect(await screen.findByText('Choisissez une heure pour réserver.')).toBeInTheDocument();

        expect(await screen.findByRole('button', { name: '09:30' })).toBeDisabled();
        press('09:00');
        press(/^Réserver lun\. 4 janv\..*09:00$/);
        expect(await screen.findByText('Ce créneau vient d’être pris.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: '09:00' })).toHaveAttribute('aria-pressed', 'false');
        await waitFor(() => expect(sent(received, 'GET', '/organizations/o1/slots')).toHaveLength(2));

        answer = order({ kind: 'BOOKING', serviceName: 'Coupe homme', quantity: 1, slotStart: '2027-01-04T15:00+01:00' });
        press('15:00');
        press(/^Réserver lun\. 4 janv\./);
        expect(await screen.findByRole('dialog', { name: 'Demande envoyée' })).toHaveTextContent('Bon de réservation');
        expect(sent(received, 'POST', '/organizations/o1/orders')[1]!.body).toMatchObject({ kind: 'BOOKING', slot: '2027-01-04T15:00+01:00' });
    });

    it('un devis se demande en décrivant son besoin', async () => {
        const received = serve({ ...routes, 'POST /organizations/o1/orders': order({ kind: 'QUOTE', serviceName: null, quantity: 1, amount: null }) });
        signIn();
        open();
        fireEvent.click(await screen.findByRole('button', { name: 'Demander un devis' }));
        type('Votre téléphone', '699001122');
        press('Envoyer la demande');
        expect(await screen.findByText('Décrivez votre besoin pour recevoir un devis.')).toBeInTheDocument();
        type('De quoi avez-vous besoin ?', 'Six coiffures de mariage');
        press('Envoyer la demande');
        expect(await screen.findByRole('dialog', { name: 'Demande envoyée' })).toHaveTextContent('À convenir');
        const { body } = sent(received, 'POST', '/organizations/o1/orders')[0]!;
        expect(body).toMatchObject({ kind: 'QUOTE', note: 'Six coiffures de mariage' });
        expect(body).not.toHaveProperty('expectedPrice');
    });

    it('une activité en pause l’annonce et n’offre rien', async () => {
        serve({ ...routes, 'GET /organizations/o1/activity': { ...activity, status: 'PAUSED' } });
        open();
        expect(await screen.findByText(/ne prend pas de nouvelles demandes en ligne/)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Huile de coco' })).toBeNull();
    });
});

describe('suivre et répondre', () => {
    const details = (first: Order, answers: Record<string, unknown>) => {
        const received = serve({ 'GET /orders/d1': first, 'GET /orders/mine': { content: [], totalPages: 0 }, ...answers });
        show(<OrderDetails orderId="d1" onBack={() => { }} />);
        return received;
    };

    it('le client accepte le montant exact du devis', async () => {
        const quoted = order({ kind: 'QUOTE', status: 'QUOTED', amount: 55000, actions: ['ACCEPT_QUOTE', 'CANCEL'] });
        const received = details(quoted, { 'POST /orders/d1/accept-quote': { ...quoted, status: 'ACCEPTED', actions: [], updatedAt: '2026-12-26T11:00:00Z' } });
        fireEvent.click(await screen.findByRole('button', { name: money('Accepter le devis de 55 000 FCFA') }));
        expect(await screen.findByText('Devis accepté. L\'entreprise est prévenue.')).toBeInTheDocument();
        expect(sent(received, 'POST', '/orders/d1/accept-quote')[0]!.body).toEqual({ amount: 55000 });
    });

    it('annuler demande confirmation', async () => {
        const received = details(order(), { 'POST /orders/d1/cancel': order({ status: 'CANCELLED', cancelledBy: 'CUSTOMER', actions: [], updatedAt: '2026-12-26T11:00:00Z' }) });
        fireEvent.click(await screen.findByRole('button', { name: 'Annuler la demande' }));
        expect(sent(received, 'POST', '/orders/d1/cancel')).toHaveLength(0);
        press('Oui, annuler');
        expect(await screen.findByText('Vous avez annulé cette demande.')).toBeInTheDocument();
    });

    it('l’entreprise doit expliquer un refus, pas une acceptation', async () => {
        const mine = order({ viewer: 'BUSINESS', actions: ['ACCEPT', 'REJECT'] });
        const received = details(mine, { 'PUT /orders/d1/status': { ...mine, status: 'REJECTED', actions: [], businessMessage: 'Rupture de stock.', updatedAt: '2026-12-26T11:00:00Z' } });
        expect(await screen.findByRole('link', { name: '+237 600 00 00 51' })).toHaveAttribute('href', 'tel:+237600000051');
        press('Refuser');
        expect(await screen.findByText(/Expliquez au client pourquoi/)).toBeInTheDocument();
        type('Message au client', 'Rupture de stock.');
        press('Refuser');
        expect(await screen.findByText('Vous avez refusé cette demande.')).toBeInTheDocument();
        expect(sent(received, 'PUT', '/orders/d1/status').map((r) => r.body)).toEqual([{ status: 'REJECTED', message: 'Rupture de stock.' }]);
    });

    it('le devis part avec un montant lisible comme on l’écrit', async () => {
        const mine = order({ viewer: 'BUSINESS', kind: 'QUOTE', amount: null, actions: ['QUOTE', 'REJECT'] });
        const received = details(mine, { 'PUT /orders/d1/quote': { ...mine, status: 'QUOTED', amount: 1250000, updatedAt: '2026-12-26T11:00:00Z' } });
        fireEvent.click(await screen.findByRole('button', { name: 'Envoyer le devis' }));
        expect(await screen.findByText('Indiquez un montant supérieur à zéro.')).toBeInTheDocument();
        type('Votre prix', '1 250 000');
        press('Envoyer le devis');
        expect(await screen.findByText('Devis envoyé au client.')).toBeInTheDocument();
        expect(sent(received, 'PUT', '/orders/d1/quote')[0]!.body).toEqual({ amount: 1250000 });
    });

    it('dit franchement que la vente n’est pas encore dans le système Yowyob', async () => {
        details(order({ viewer: 'BUSINESS', status: 'COMPLETED', actions: [] }), {});
        expect(await screen.findByText(/ne l'a pas encore enregistrée/)).toBeInTheDocument();
    });

    it('explique ce qui a été vérifié automatiquement', async () => {
        details(order({ status: 'FAILED', actions: [], notes: ['Montant minimum : 8 000 FCFA'] }), {});
        const why = (await screen.findByText('Pourquoi')).parentElement!;
        expect(within(why).getByText('Montant minimum : 8 000 FCFA')).toBeInTheDocument();
    });
});
