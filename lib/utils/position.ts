export interface MapPoint {
    lat: number;
    lng: number;
}

/** Position de l'appareil, demandée seulement quand la personne la réclame. */
export function currentPosition(): Promise<MapPoint> {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error('geolocation'));
        navigator.geolocation.getCurrentPosition(({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }), reject, { timeout: 10_000 });
    });
}
