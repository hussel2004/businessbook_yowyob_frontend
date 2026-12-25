/** Règles de calcul du site, sans écran. */
import { firstWrongDay } from '@/components/features/activity/schedule-editor';
import { nextOpenDays } from '@/components/features/orders/slot-picker';
import { initials } from '@/components/ui/avatar';
import { visiblePages } from '@/components/ui/pagination';
import { isEmail, isStrongPassword, isUsername } from '@/lib/utils/account';
import { byCategoryTree, matchesText } from '@/lib/utils/categories';
import { contactUrl, networkName } from '@/lib/utils/contacts';
import { toCsv } from '@/lib/utils/csv';
import { escapeHtml } from '@/lib/utils/html';
import { directionsUrl, isOtherProgram, safeExternalUrl, safeRedirect } from '@/lib/utils/links';
import { hoursText, isOpenNow, type DayHours } from '@/lib/utils/opening-hours';
import { endOfDay, promotionState, startOfDay, toDay } from '@/lib/utils/promotion';
import { unitPrice } from '@/lib/utils/service-price';

describe('liens', () => {
    it('ne laisse passer que le web, l’e-mail et le téléphone', () => {
        expect(safeExternalUrl('exemple.cm/menu')).toBe('https://exemple.cm/menu');
        expect(safeExternalUrl(' http://exemple.cm ')).toBe('http://exemple.cm/');
        expect(safeExternalUrl('mailto:a@b.cm')).toBe('mailto:a@b.cm');
        for (const danger of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', 'vbscript:x', '', '   ', null]) {
            expect(safeExternalUrl(danger)).toBeUndefined();
        }
    });
    it('ne renvoie jamais vers un autre site après la connexion', () => {
        expect(safeRedirect('/orders?order=1')).toBe('/orders?order=1');
        for (const elsewhere of ['//pirate.com', '/\\pirate.com', 'https://pirate.com', 'orders', '', null]) {
            expect(safeRedirect(elsewhere)).toBe('/dashboard');
        }
    });
    it('comprend un nom de compte comme une adresse complète', () => {
        expect(contactUrl('phone', '+237 6 99-00')).toBe('tel:+23769900');
        expect(contactUrl('whatsapp', '+237 6 99 00 11 22')).toBe('https://wa.me/237699001122');
        expect(contactUrl('instagram', '@salon_awa')).toBe('https://instagram.com/salon_awa');
        expect(contactUrl('facebook', 'https://facebook.com/salon')).toBe('https://facebook.com/salon');
        expect(contactUrl('facebook', 'javascript:alert(1)')).toBe('https://facebook.com/javascript%3Aalert(1)');
        expect(contactUrl('website', 'javascript:alert(1)')).toBeUndefined();
        expect(networkName('whatsapp')).toBe('WhatsApp');
        expect(networkName('telegram')).toBe('Telegram');
    });
    it('n’ouvre un itinéraire que pour un lieu situé', () => {
        expect(directionsUrl({ latitude: 0, longitude: 9.7 })).toContain('destination=0,9.7');
        expect(directionsUrl({ latitude: 4, longitude: null })).toBeUndefined();
    });
    it('neutralise le HTML d’une saisie', () => {
        expect(escapeHtml('<img onerror="x">&\'')).toBe('&#60;img onerror=&#34;x&#34;&#62;&#38;&#39;');
        expect(escapeHtml(null)).toBe('');
    });
});

describe('prix ferme', () => {
    const price = (priceType: any, priceMin: any, priceMax: any = null, currency = 'XAF') => unitPrice({ priceType, priceMin, priceMax, currency });
    it('n’existe que sans ambiguïté', () => {
        expect(price('fixed', 3000)).toBe(3000);
        expect(price('fixed', 3000, 3000)).toBe(3000);
        expect(price('free', null)).toBe(0);
        expect(price('fixed', 0)).toBe(0);
        for (const unclear of [price('range', 3000, 9000), price('fixed', 3000, 9000), price('starting_from', 3000), price('by_quote', null), price('fixed', null), price('fixed', 5, null, 'EUR')]) {
            expect(unclear).toBeNull();
        }
    });
});

describe('horaires d’ouverture', () => {
    const at = (iso: string) => new Date(iso); // le Cameroun est en UTC+1
    const day = (dayOfWeek: number, plus: Partial<DayHours>): DayHours => ({ dayOfWeek, ...plus });
    it('se lisent à l’heure du Cameroun, avec ou sans secondes', () => {
        const monday = [day(1, { opensAt: '08:00:00', closesAt: [12, 0], opensAt2: '14:00', closesAt2: '18:00' })];
        expect(isOpenNow(monday, at('2027-01-04T07:00:00Z'))).toBe(true);
        expect(isOpenNow(monday, at('2027-01-04T06:59:00Z'))).toBe(false);
        expect(isOpenNow(monday, at('2027-01-04T11:30:00Z'))).toBe(false);
        expect(isOpenNow(monday, at('2027-01-04T16:59:00Z'))).toBe(true);
        expect(isOpenNow(monday, at('2027-01-04T17:00:00Z'))).toBe(false);
        expect(hoursText(monday[0])).toBe('08:00 – 12:00, 14:00 – 18:00');
    });
    it('passent minuit, même du dimanche au lundi', () => {
        const sunday = [day(7, { opensAt: '20:00', closesAt: '02:00' })];
        expect(isOpenNow(sunday, at('2027-01-03T22:30:00Z'))).toBe(true);
        expect(isOpenNow(sunday, at('2027-01-04T00:30:00Z'))).toBe(true);
        expect(isOpenNow(sunday, at('2027-01-04T01:00:00Z'))).toBe(false);
    });
    it('distinguent « fermé » de « non renseigné »', () => {
        expect(isOpenNow([], at('2027-01-04T10:00:00Z'))).toBeNull();
        expect(isOpenNow(undefined)).toBeNull();
        expect(isOpenNow([day(1, { isClosed: true, opensAt: '08:00', closesAt: '18:00' })], at('2027-01-04T10:00:00Z'))).toBe(false);
        expect(hoursText(day(1, { isClosed: true }))).toBe('');
        expect(isOpenNow([day(1, { is24h: true })], at('2027-01-04T22:59:00Z'))).toBe(true);
    });
});

describe('heures de réservation', () => {
    const range = (start: string, end: string, places = 1) => ({ start, end, stepMinutes: 30, places });
    it('signalent le premier jour qui ne tient pas', () => {
        expect(firstWrongDay({})).toBeNull();
        expect(firstWrongDay({ 1: [range('08:00', '12:00'), range('12:00', '00:00')] })).toBeNull();
        expect(firstWrongDay({ 2: [range('14:00', '18:00'), range('08:00', '15:00')] })).toBe(2);
        expect(firstWrongDay({ 3: [range('18:00', '08:00')], 5: [range('', '')] })).toBe(3);
        expect(firstWrongDay({ 4: [range('08:00', '08:15')] })).toBe(4);
        expect(firstWrongDay({ 5: [range('08:00', '18:00', 0)] })).toBe(5);
    });
    it('proposent les jours ouverts depuis aujourd’hui chez l’entreprise', () => {
        // Dimanche 23 h 30 à Londres, déjà lundi à Douala
        expect(nextOpenDays([1, 3], 'Africa/Douala', new Date('2027-01-03T23:30:00Z')).slice(0, 3)).toEqual(['2027-01-04', '2027-01-06', '2027-01-11']);
        expect(nextOpenDays([], 'Africa/Douala')).toEqual([]);
    });
});

describe('promotions', () => {
    const now = Date.parse('2027-03-12T10:00:00Z');
    const promo = (plus: object) => promotionState({ status: 'active', startDate: '2027-03-01T00:00:00Z', endDate: '2027-03-20T00:00:00Z', maxUses: null, currentUses: 0, ...plus } as any, now);
    it('ont un état qui tient compte des dates et de la limite', () => {
        expect(promo({})).toBe('running');
        expect(promo({ startDate: '2027-03-13T00:00:00Z' })).toBe('scheduled');
        expect(promo({ endDate: '2027-03-12T09:59:00Z' })).toBe('ended');
        expect(promo({ status: 'cancelled' })).toBe('ended');
        expect(promo({ status: 'draft' })).toBe('draft');
        expect(promo({ status: 'paused' })).toBe('paused');
        expect(promo({ maxUses: 5, currentUses: 5 })).toBe('usedUp');
        expect(promo({ maxUses: 0, currentUses: 5 })).toBe('running');
    });
    it('durent du début du premier jour à la fin du dernier', () => {
        expect(toDay(startOfDay('2027-03-12'))).toBe('2027-03-12');
        expect(toDay(endOfDay('2027-03-12'))).toBe('2027-03-12');
        expect(Date.parse(endOfDay('2027-03-12')) - Date.parse(startOfDay('2027-03-12'))).toBe(86_399_000);
    });
});

describe('comptes', () => {
    it('suivent les règles du serveur', () => {
        expect(isStrongPassword('DemoLocale123!')).toBe(true);
        for (const weak of ['Court1!', 'sansmajuscule1!', 'SANSMINUSCULE1!', 'SansChiffre!!', 'SansSymbole123']) expect(isStrongPassword(weak)).toBe(false);
        expect(isEmail(' a@b.cm ')).toBe(true);
        expect(isEmail('a@b')).toBe(false);
        expect(isUsername('awa.ndiaye-1')).toBe(true);
        for (const wrong of ['aw', '.awa', 'awa ndiaye', 'awa!']) expect(isUsername(wrong)).toBe(false);
    });
});

describe('listes', () => {
    it('range chaque sous-catégorie sous la sienne, même orpheline', () => {
        const c = (id: string, parentId: string | null = null) => ({ id, parentId });
        expect(byCategoryTree([c('a'), c('b1', 'b'), c('b'), c('x', 'disparue'), c('b2', 'b')]).map((x) => x.id)).toEqual(['a', 'b', 'b1', 'b2', 'x']);
        expect(matchesText('Hôtellerie & Tourisme', 'hotel')).toBe(true);
    });
    it('montre les pages voisines et saute les autres', () => {
        expect(visiblePages(1, 1)).toEqual([1]);
        expect(visiblePages(1, 3)).toEqual([1, 2, 3]);
        expect(visiblePages(5, 9)).toEqual([1, null, 4, 5, 6, null, 9]);
        expect(visiblePages(4, 6)).toEqual([1, 2, 3, 4, 5, 6]);
    });
    it('résume un nom en deux initiales', () => {
        expect(initials('Awa Ngo Mballa')).toBe('AM');
        expect(initials(' émile ')).toBe('É');
        expect(initials('')).toBe('');
    });
    it('écrit un tableau que le tableur ouvre sans dégât', () => {
        expect(toCsv([['Jour', 'Vues'], ['1 ; 2', 3], ['dit "oui"', 4]])).toBe('\uFEFFJour;Vues\r\n"1 ; 2";3\r\n"dit ""oui""";4');
    });
});

describe('liens vers l’espace développeur', () => {
    it.each(['/developpeur', '/developpeur/console', '/developpeur?plan=PRO'])('%s appartient à un autre programme', (path) => {
        expect(isOtherProgram(path)).toBe(true);
        expect(safeRedirect(path)).toBe(path);
    });

    it.each(['/', '/dashboard', '/developpeurs', '/business/developpeur'])('%s reste dans le site', (path) => {
        expect(isOtherProgram(path)).toBe(false);
    });
});
