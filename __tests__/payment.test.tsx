/** Attendre la confirmation d'un paiement Mobile Money. */
import { act, fireEvent, screen } from '@testing-library/react';

import { PendingPayment } from '@/components/features/billing/pending-payment';
import { mobileMoneyNumber } from '@/components/features/billing/checkout-modal';
import { show } from '@/test/support';

const later = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

describe('paiement en attente', () => {
    beforeEach(() => { jest.useFakeTimers(); });
    afterEach(() => { jest.useRealTimers(); });

    it('se confirme tout seul, sans quitter la page', async () => {
        const check = jest.fn().mockResolvedValue('PENDING');
        const settled = jest.fn();
        show(<PendingPayment payUrl="https://operateur.exemple/payer" check={check} onSettled={settled} />);
        await later(0);
        expect(check).toHaveBeenCalledTimes(1);
        expect(settled).not.toHaveBeenCalled();
        check.mockResolvedValue('SUCCESS');
        await later(10_000);
        expect(settled).toHaveBeenCalledWith('SUCCESS');
    });

    it('un ancien paiement n’est relu qu’à l’ouverture et à la demande', async () => {
        const check = jest.fn().mockResolvedValue('PENDING');
        show(<PendingPayment check={check} onSettled={jest.fn()} />);
        await later(60_000);
        expect(check).toHaveBeenCalledTimes(1);
        fireEvent.click(screen.getByRole('button', { name: 'Vérifier le paiement' }));
        await later(100);
        expect(check).toHaveBeenCalledTimes(2);
        expect(screen.getByText("L'opérateur n'a pas encore confirmé le paiement.")).toBeInTheDocument();
    });
});

describe('numéro Mobile Money', () => {
    it.each([['6 99 00 11 22', '699001122'], ['+237 699 00 11 22', '699001122'], ['00237699001122', '699001122'], ['222 23 45 67', null], ['699', null]])(
        '%s → %s', (written, kept) => expect(mobileMoneyNumber(written)).toBe(kept));
});
