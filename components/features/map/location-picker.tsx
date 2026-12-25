'use client';

import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useTranslations } from 'next-intl';
import { LocateFixed } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { mapMarker } from '@/lib/utils/map-marker';
import { currentPosition, type MapPoint } from '@/lib/utils/position';

/** Centre de Yaoundé, le temps que la personne place son repère */
const START: MapPoint = { lat: 3.848, lng: 11.5021 };

function Pin({ point, onPick }: { point: MapPoint | null; onPick: (point: MapPoint) => void }) {
    const map = useMap();
    useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
    const lat = point?.lat, lng = point?.lng;
    useEffect(() => { if (lat != null && lng != null) map.panTo([lat, lng]); }, [lat, lng, map]);
    return point && <Marker position={point} icon={mapMarker} />;
}

/** Place un lieu sur la carte, d'un clic ou avec la position de l'appareil. */
export default function LocationPicker({ point, onPick }: { point: MapPoint | null; onPick: (point: MapPoint) => void }) {
    const t = useTranslations('branches');
    const [locating, setLocating] = useState(false);
    const locate = () => {
        setLocating(true);
        currentPosition().then(onPick, () => toast.error(t('locationRefused'))).finally(() => setLocating(false));
    };
    return (
        <div className="relative z-0 h-72 overflow-hidden rounded-lg border">
            <MapContainer center={point ?? START} zoom={13} className="h-full w-full">
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Pin point={point} onPick={onPick} />
            </MapContainer>
            <Button type="button" variant="outline" size="sm" className="absolute right-3 top-3 z-[1000] bg-background shadow" isLoading={locating} onClick={locate}>
                <LocateFixed className="mr-2 h-4 w-4" aria-hidden /> {t('hereNow')}
            </Button>
        </div>
    );
}
