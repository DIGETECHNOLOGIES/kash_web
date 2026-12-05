'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLocationStore, CAMEROON_PRESETS } from '@/store/locationStore';
import { MapPin, Navigation, Compass, Layers, Check } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

interface LeafletMapProps {
    onSelectLocation?: (lat: number, lon: number, name?: string) => void;
    items?: Array<{
        id: string | number;
        name: string;
        latitude?: number;
        longitude?: number;
        price?: number;
        shopName?: string;
        distance_km?: number;
    }>;
    height?: string;
    showControls?: boolean;
}

export default function LeafletMap({
    onSelectLocation,
    items = [],
    height = '400px',
    showControls = true,
}: LeafletMapProps) {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<any>(null);
    const userMarkerRef = useRef<any>(null);
    const itemMarkersLayerRef = useRef<any>(null);

    const { latitude, longitude, locationName, setCoordinates, detectGpsLocation } = useLocationStore();
    const [detecting, setDetecting] = useState(false);

    // Initial center (default Bambili/Bamenda or user's coordinates)
    const initialLat = latitude || 5.9897;
    const initialLon = longitude || 10.2526;

    useEffect(() => {
        let isMounted = true;

        async function initMap() {
            if (!mapContainerRef.current || mapInstanceRef.current) return;

            const L = (await import('leaflet')).default;

            // Fix default icon issues with Next.js/Webpack
            delete (L.Icon.Default.prototype as any)._getIconUrl;
            L.Icon.Default.mergeOptions({
                iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
                iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
                shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
            });

            const map = L.map(mapContainerRef.current).setView([initialLat, initialLon], 13);
            mapInstanceRef.current = map;

            // Free OpenStreetMap Tiles - 100% Free, No API Key
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
                maxZoom: 19,
            }).addTo(map);

            // Layer group for item pins
            const itemLayer = L.layerGroup().addTo(map);
            itemMarkersLayerRef.current = itemLayer;

            // Custom pulsing user marker icon
            const userIcon = L.divIcon({
                className: 'custom-user-marker',
                html: `<div style="
                    background: #10b981;
                    width: 22px;
                    height: 22px;
                    border-radius: 50%;
                    border: 3px solid #ffffff;
                    box-shadow: 0 0 12px rgba(16,185,129,0.7);
                    position: relative;
                "><div style="
                    position: absolute;
                    inset: -6px;
                    border-radius: 50%;
                    border: 2px solid #10b981;
                    opacity: 0.5;
                    animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
                "></div></div>`,
                iconSize: [22, 22],
                iconAnchor: [11, 11],
            });

            if (latitude && longitude) {
                userMarkerRef.current = L.marker([latitude, longitude], { icon: userIcon })
                    .addTo(map)
                    .bindPopup(`<b>Your Search Location</b><br/>${locationName}`);
            }

            // Map click listener to select location
            map.on('click', (e: any) => {
                const { lat, lng } = e.latlng;
                handleChooseCoordinates(lat, lng, L);
            });
        }

        initMap();

        return () => {
            isMounted = false;
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, []);

    // Sync user location marker when store changes
    useEffect(() => {
        if (!mapInstanceRef.current || !latitude || !longitude) return;

        import('leaflet').then((module) => {
            const L = module.default;
            const map = mapInstanceRef.current;

            if (userMarkerRef.current) {
                userMarkerRef.current.setLatLng([latitude, longitude]);
                userMarkerRef.current.setPopupContent(`<b>Your Search Location</b><br/>${locationName}`);
            } else {
                const userIcon = L.divIcon({
                    className: 'custom-user-marker',
                    html: `<div style="
                        background: #10b981;
                        width: 22px;
                        height: 22px;
                        border-radius: 50%;
                        border: 3px solid #ffffff;
                        box-shadow: 0 0 12px rgba(16,185,129,0.7);
                    "></div>`,
                    iconSize: [22, 22],
                    iconAnchor: [11, 11],
                });

                userMarkerRef.current = L.marker([latitude, longitude], { icon: userIcon })
                    .addTo(map)
                    .bindPopup(`<b>Your Search Location</b><br/>${locationName}`);
            }

            map.setView([latitude, longitude], map.getZoom() || 13, { animate: true });
        });
    }, [latitude, longitude, locationName]);

    // Plot items (shops/products) on the map
    useEffect(() => {
        if (!mapInstanceRef.current || !itemMarkersLayerRef.current) return;

        import('leaflet').then((module) => {
            const L = module.default;
            const itemLayer = itemMarkersLayerRef.current;
            itemLayer.clearLayers();

            items.forEach((item) => {
                if (item.latitude && item.longitude) {
                    const pinIcon = L.divIcon({
                        className: 'item-pin',
                        html: `<div style="
                            background: #6366f1;
                            color: #ffffff;
                            font-weight: 800;
                            font-size: 10px;
                            padding: 3px 6px;
                            border-radius: 12px;
                            border: 2px solid #ffffff;
                            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                            white-space: nowrap;
                        ">${item.price ? `${item.price.toLocaleString()} F` : '📍'}</div>`,
                        iconAnchor: [15, 12],
                    });

                    const popupContent = `
                        <div style="font-family: inherit; font-size: 12px; line-height: 1.4;">
                            <b style="font-size: 13px; color: #111;">${item.name}</b><br/>
                            ${item.shopName ? `<span style="color: #666;">Store: ${item.shopName}</span><br/>` : ''}
                            ${item.distance_km != null ? `<span style="color: #10b981; font-weight: bold;">📍 ${item.distance_km < 1 ? '< 1 km' : `${item.distance_km} km`} away</span><br/>` : ''}
                            ${item.price ? `<b style="color: #6366f1; font-size: 14px;">${item.price.toLocaleString()} XAF</b>` : ''}
                        </div>
                    `;

                    L.marker([item.latitude, item.longitude], { icon: pinIcon })
                        .addTo(itemLayer)
                        .bindPopup(popupContent);
                }
            });
        });
    }, [items]);

    const handleChooseCoordinates = async (lat: number, lng: number, L?: any) => {
        let name = '';
        // Check if close to preset
        const preset = CAMEROON_PRESETS.find(
            p => Math.abs(p.latitude - lat) < 0.02 && Math.abs(p.longitude - lng) < 0.02
        );
        if (preset) {
            name = preset.name;
        }

        setCoordinates(lat, lng, name || undefined, false);
        if (onSelectLocation) {
            onSelectLocation(lat, lng, name);
        }
    };

    const handleDetectGps = async () => {
        setDetecting(true);
        try {
            const coords = await detectGpsLocation();
            if (coords && onSelectLocation) {
                onSelectLocation(coords.latitude, coords.longitude, 'My GPS Location');
            }
        } finally {
            setDetecting(false);
        }
    };

    const handleSelectPreset = (preset: typeof CAMEROON_PRESETS[0]) => {
        setCoordinates(preset.latitude, preset.longitude, preset.name, false);
        if (onSelectLocation) {
            onSelectLocation(preset.latitude, preset.longitude, preset.name);
        }
    };

    return (
        <div className="relative w-full rounded-3xl overflow-hidden border border-border shadow-lg bg-surface">
            {/* Quick Location Pills */}
            {showControls && (
                <div className="p-3 bg-surface/90 backdrop-blur-md border-b border-border/60 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 overflow-x-auto py-1 text-xs">
                        <span className="font-bold text-text-secondary uppercase tracking-wider text-[10px] mr-1 flex items-center gap-1">
                            <Compass size={13} className="text-primary" /> Hyper-Local:
                        </span>
                        {CAMEROON_PRESETS.slice(0, 4).map((p) => {
                            const isSelected =
                                latitude != null &&
                                Math.abs(latitude - p.latitude) < 0.01 &&
                                Math.abs(longitude! - p.longitude) < 0.01;

                            return (
                                <button
                                    key={p.name}
                                    type="button"
                                    onClick={() => handleSelectPreset(p)}
                                    className={`px-3 py-1.5 rounded-full font-bold transition flex items-center gap-1 ${
                                        isSelected
                                            ? 'bg-primary text-white shadow-md shadow-primary/20'
                                            : 'bg-muted/70 hover:bg-muted text-text-secondary hover:text-text'
                                    }`}
                                >
                                    {isSelected && <Check size={12} />}
                                    {p.name.split(' (')[0]}
                                </button>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={handleDetectGps}
                        disabled={detecting}
                        className="px-3 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition shrink-0"
                    >
                        <Navigation size={13} className={detecting ? 'animate-spin' : ''} />
                        {detecting ? 'Locating...' : 'Use My GPS'}
                    </button>
                </div>
            )}

            {/* Map Container */}
            <div
                ref={mapContainerRef}
                style={{ height, width: '100%', minHeight: '280px', zIndex: 10 }}
                className="w-full"
            />

            {/* Map helper notice */}
            <div className="absolute bottom-2 left-2 z-20 bg-black/70 backdrop-blur-xs text-white text-[10px] px-2.5 py-1 rounded-md pointer-events-none flex items-center gap-1">
                <MapPin size={10} className="text-emerald-400" /> Click anywhere on map to change search center
            </div>
        </div>
    );
}
