import { useEffect, useRef } from 'react';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { DRC_BOUNDS, DRC_CENTER, DRC_CITIES, type DrcCity } from '../lib/drc';

export interface DrcMapMarker {
  id: string;
  name: string;
  lat: number;
  lng: number;
  color?: string;
}

interface Props {
  selected?: string;
  onSelect?: (city: DrcCity) => void;
  markers?: DrcMapMarker[];
  height?: number;
  className?: string;
  ariaLabel?: string;
}

/**
 * DRC-centred Leaflet map. Tiles come from OpenStreetMap (attributed by the
 * map itself), so it needs an internet connection; the city markers still
 * render when tiles are unavailable.
 */
export default function DrcMap({ selected, onSelect, markers, height = 320, className = '', ariaLabel = 'Carte de la RDC' }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const cityMarkersRef = useRef<Record<string, L.CircleMarker>>({});
  const selectRef = useRef(onSelect);
  const selectedRef = useRef(selected);
  selectRef.current = onSelect;
  selectedRef.current = selected;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: DRC_CENTER,
      zoom: 5,
      minZoom: 4,
      maxZoom: 10,
      maxBounds: DRC_BOUNDS,
      maxBoundsViscosity: 1,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
    }).addTo(map);

    cityMarkersRef.current = {};
    DRC_CITIES.forEach((city) => {
      const active = city.name === selectedRef.current;
      const marker = L.circleMarker([city.lat, city.lng], {
        radius: active ? 9 : 7,
        color: active ? '#075b36' : '#ffffff',
        weight: active ? 3 : 2,
        fillColor: active ? '#f7c843' : '#119447',
        fillOpacity: 1,
      }).addTo(map);
      marker.bindTooltip(`${city.name} · ${city.province}`, {
        direction: 'top',
        offset: [0, -6],
        opacity: 0.95,
      });
      marker.on('click', () => selectRef.current?.(city));
      cityMarkersRef.current[city.name] = marker;
    });

    (markers ?? []).forEach((item) => {
      const dot = L.circleMarker([item.lat, item.lng], {
        radius: 6,
        color: '#ffffff',
        weight: 2,
        fillColor: item.color ?? '#f7c843',
        fillOpacity: 1,
      }).addTo(map);
      dot.bindTooltip(item.name, { direction: 'top', offset: [0, -6], opacity: 0.95 });
    });

    return () => {
      map.remove();
      mapRef.current = null;
      cityMarkersRef.current = {};
    };
  }, [markers]);

  useEffect(() => {
    Object.entries(cityMarkersRef.current).forEach(([name, marker]) => {
      const active = name === selected;
      marker.setStyle({
        fillColor: active ? '#f7c843' : '#119447',
        color: active ? '#075b36' : '#ffffff',
        weight: active ? 3 : 2,
      });
      marker.setRadius(active ? 9 : 7);
    });
  }, [selected]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className={`relative z-0 w-full overflow-hidden rounded-[1.4rem] ring-1 ring-line ${className}`}
      role="region"
      aria-label={ariaLabel}
    />
  );
}
