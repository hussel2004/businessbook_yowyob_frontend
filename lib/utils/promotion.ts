import type { Promotion } from '@/lib/api/public';

export type PromotionState = 'draft' | 'paused' | 'scheduled' | 'running' | 'usedUp' | 'ended';

/** Où en est une promotion : le statut enregistré ne dit rien de ses dates ni de sa limite d'utilisations. */
export function promotionState(
    promo: Pick<Promotion, 'status' | 'startDate' | 'endDate' | 'maxUses' | 'currentUses'>,
    now = Date.now(),
): PromotionState {
    if (promo.status === 'expired' || promo.status === 'cancelled' || new Date(promo.endDate).getTime() < now) return 'ended';
    if (promo.status !== 'active') return promo.status === 'paused' ? 'paused' : 'draft';
    if (new Date(promo.startDate).getTime() > now) return 'scheduled';
    if (promo.maxUses && (promo.currentUses ?? 0) >= promo.maxUses) return 'usedUp';
    return 'running';
}

/** Jour « 2027-03-12 » d'un instant, à l'heure de l'appareil, pour un champ de date. */
export function toDay(instant: string | Date): string {
    const d = new Date(instant);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

/** Une promotion commence au début de son premier jour… */
export const startOfDay = (day: string) => new Date(`${day}T00:00:00`).toISOString();
/** … et vaut encore toute sa dernière journée. */
export const endOfDay = (day: string) => new Date(`${day}T23:59:59`).toISOString();
