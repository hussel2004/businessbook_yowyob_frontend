'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { Marker as LeafletMarker } from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Search } from 'lucide-react';
import { OnlineTag, Rating } from '@/components/features/organizations/business-card';
import { Button } from '@/components/ui/button';
import type { AgencySummary } from '@/lib/api/public';
import { directionsUrl } from '@/lib/utils/links';
import { mapMarker } from '@/lib/utils/map-marker';

export type LocatedAgency = AgencySummary & { latitude: number; longitude: number };
interface Around { lat: number; lon: number; radius: number }

interface BusinessMapProps {
    agencies: LocatedAgency[];
    /** Zone cherchée ; sans elle, la carte s'ajuste aux résultats */
    around: Around | null;
    /** Agence choisie dans la liste */
    selected: string | null;
    onSearchHere: (around: Around) => void;
}

const DOUALA: [number, number] = [4.0511, 9.7679];

function View({ agencies, around, selected, onSearchHere, markers }: BusinessMapProps & { markers: React.RefObject<Record<string, LeafletMarker | null>> }) {
    const t = useTranslations('search');
    const map = useMap();
    const { lat, lon, radius } = around ?? {};
    const points = agencies.map((a) => `${a.latitude},${a.longitude}`).join(';');

    useEffect(() => {
        if (lat != null && lon != null) {
            // Rien à bouger si la zone vient d'être choisie sur la carte elle-même
            if (map.distance(map.getCenter(), [lat, lon]) > 100) map.setView([lat, lon], Math.round(14 - Math.log2((radius ?? 10) / 2)));
        } else if (points) {
            map.fitBounds(points.split(';').map((p) => p.split(',').map(Number) as [number, number]), { padding: [40, 40], maxZoom: 15 });
        }
    }, [map, points, lat, lon, radius]);

    useEffect(() => {
        const marker = selected ? markers.current?.[selected] : null;
        if (!marker) return;
        map.setView(marker.getLatLng(), Math.max(map.getZoom(), 15));
        marker.openPopup();
    }, [map, markers, selected]);

    return (
        <Button
            size="sm"
            variant="outline"
            className="absolute left-1/2 top-3 z-[1000] -translate-x-1/2 bg-background shadow"
            onClick={() => {
                const center = map.getCenter();
                const km = map.distance(center, map.getBounds().getNorthEast()) / 1000;
                onSearchHere({ lat: Number(center.lat.toFixed(4)), lon: Number(center.lng.toFixed(4)), radius: Math.max(1, Math.round(km)) });
            }}
        >
            <Search className="mr-2 h-4 w-4" aria-hidden /> {t('searchHere')}
        </Button>
    );
}

/** Les agences trouvées, chacune à sa vraie place. */
export default function BusinessMap(props: BusinessMapProps) {
    const t = useTranslations('search');
    const markers = useRef<Record<string, LeafletMarker | null>>({});
    return (
        <MapContainer center={props.around ? [props.around.lat, props.around.lon] : DOUALA} zoom={12} className="h-full w-full">
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <View {...props} markers={markers} />
            {props.agencies.map((agency) => (
                <Marker key={agency.id} position={[agency.latitude, agency.longitude]} icon={mapMarker} ref={(marker) => { markers.current[agency.id] = marker; }}>
                    <Popup>
                        <div className="space-y-1 font-sans text-sm">
                            <p className="!m-0 text-base font-semibold">{agency.organizationName}</p>
                            <p className="!m-0">{[agency.name, agency.categoryName].filter(Boolean).join(' · ')}</p>
                            <Rating of={agency} />
                            {agency.acceptsOrders && <OnlineTag />}
                            <p className="!mb-0 !mt-2 flex gap-4 font-medium">
                                <Link href={`/business/${agency.organizationSlug}`}>{t('viewProfile')}</Link>
                                <a href={directionsUrl(agency)} target="_blank" rel="noopener noreferrer">{t('directions')}</a>
                            </p>
                        </div>
                    </Popup>
                </Marker>
            ))}
        </MapContainer>
    );
}
