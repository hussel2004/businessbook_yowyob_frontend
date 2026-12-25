/** Heure du serveur : « 08:00 », « 08:00:00 » ou [8, 0] */
type Time = string | number[] | null | undefined;

export interface DayHours {
    /** 1 = lundi, 7 = dimanche */
    dayOfWeek: number;
    opensAt?: Time;
    closesAt?: Time;
    isClosed?: boolean;
    is24h?: boolean;
    opensAt2?: Time;
    closesAt2?: Time;
}

const ZONE = 'Africa/Douala';
const DAY = 24 * 60;

function minutes(time: Time): number | null {
    if (!time) return null;
    const [h = 0, m = 0] = Array.isArray(time) ? time : String(time).split(':').map(Number);
    return h * 60 + m;
}

export function formatTime(time: Time): string {
    const total = minutes(time);
    if (total == null) return '';
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Jour et heure au Cameroun, où que soit le visiteur. */
export function nowThere(now = new Date()): { day: number; minutes: number } {
    const wall = new Date(new Intl.DateTimeFormat('sv-SE', { timeZone: ZONE, dateStyle: 'short', timeStyle: 'short' }).format(now).replace(' ', 'T') + 'Z');
    return { day: wall.getUTCDay() || 7, minutes: wall.getUTCHours() * 60 + wall.getUTCMinutes() };
}

/** Plages d'une journée en minutes ; une fermeture avant l'ouverture veut dire « le lendemain ». */
function rangesOf(day: DayHours | undefined): [number, number][] {
    if (!day || day.isClosed) return [];
    if (day.is24h) return [[0, DAY]];
    return [[day.opensAt, day.closesAt], [day.opensAt2, day.closesAt2]].flatMap(([from, to]) => {
        const start = minutes(from as Time), end = minutes(to as Time);
        return start == null || end == null ? [] : [[start, end <= start ? end + DAY : end] as [number, number]];
    });
}

/** null si l'entreprise n'a pas donné ses horaires : on ne la dit pas fermée pour autant. */
export function isOpenNow(hours: DayHours[] | undefined, now = new Date()): boolean | null {
    if (!hours?.length) return null;
    const { day, minutes: at } = nowThere(now);
    const find = (d: number) => hours.find((h) => (h.dayOfWeek || 7) === d);
    return rangesOf(find(day)).some(([from, to]) => at >= from && at < to)
        || rangesOf(find(day === 1 ? 7 : day - 1)).some(([, to]) => at < to - DAY);
}

/** « 08:00 – 12:00, 14:00 – 18:00 » ; vide si fermé ce jour-là. */
export function hoursText(day: DayHours | undefined): string {
    if (!day || day.isClosed) return '';
    if (day.is24h) return '24 h / 24';
    return [[day.opensAt, day.closesAt], [day.opensAt2, day.closesAt2]]
        .filter(([from, to]) => from && to)
        .map(([from, to]) => `${formatTime(from as Time)} – ${formatTime(to as Time)}`)
        .join(', ');
}
