import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import icon2x from 'leaflet/dist/images/marker-icon-2x.png';
import shadow from 'leaflet/dist/images/marker-shadow.png';

/** Repère de carte servi par le site lui-même, sans dépendre d'un autre serveur. */
export const mapMarker = L.icon({
    iconUrl: icon.src,
    iconRetinaUrl: icon2x.src,
    shadowUrl: shadow.src,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});
