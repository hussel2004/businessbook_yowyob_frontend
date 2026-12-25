'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Agency } from '@/lib/api/public';
import { cn } from '@/lib/utils/cn';
import { escapeHtml } from '@/lib/utils/html';
import { mapMarker } from '@/lib/utils/map-marker';

/** Carte d'une agence. À n'afficher que si sa position est connue. */
export default function AgencyMap({ agency, className }: { agency: Agency; className?: string }) {
    const container = useRef<HTMLDivElement>(null);
    const { latitude, longitude, streetLine1 } = agency.address ?? {};
    const name = agency.name;

    useEffect(() => {
        if (!container.current || latitude == null || longitude == null) return;
        const map = L.map(container.current, { center: [latitude, longitude], zoom: 15, scrollWheelZoom: false });
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(map);
        L.marker([latitude, longitude], { icon: mapMarker })
            .addTo(map)
            .bindPopup(`<strong>${escapeHtml(name)}</strong><br>${escapeHtml(streetLine1)}`);
        return () => { map.remove(); };
    }, [latitude, longitude, name, streetLine1]);

    return <div ref={container} className={cn('z-0 h-full w-full rounded-lg', className)} />;
}
