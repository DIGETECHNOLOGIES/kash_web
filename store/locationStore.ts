import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface LocationState {
    latitude: number | null;
    longitude: number | null;
    locationName: string;
    isGps: boolean;
    setCoordinates: (latitude: number, longitude: number, locationName?: string, isGps?: boolean) => void;
    detectGpsLocation: () => Promise<{ latitude: number; longitude: number } | null>;
    clearLocation: () => void;
}

export const CAMEROON_PRESETS = [
    { name: 'Bambili (Bamenda)', latitude: 5.9897, longitude: 10.2526 },
    { name: 'Commercial Avenue (Bamenda)', latitude: 5.9592, longitude: 10.1580 },
    { name: 'Up Station (Bamenda)', latitude: 5.9550, longitude: 10.1650 },
    { name: 'Mile 4 (Bamenda)', latitude: 5.9720, longitude: 10.1800 },
    { name: 'Douala (Akwa)', latitude: 4.0511, longitude: 9.7679 },
    { name: 'Yaoundé (Centre)', latitude: 3.8480, longitude: 11.5021 },
    { name: 'Buea (Molyko)', latitude: 4.1560, longitude: 9.2435 },
    { name: 'Limbe', latitude: 4.0242, longitude: 9.2136 },
];

export const useLocationStore = create<LocationState>()(
    persist(
        (set, get) => ({
            latitude: null,
            longitude: null,
            locationName: 'All Cameroon',
            isGps: false,

            setCoordinates: (latitude, longitude, locationName, isGps = false) => {
                let name = locationName;
                if (!name) {
                    const match = CAMEROON_PRESETS.find(
                        p => Math.abs(p.latitude - latitude) < 0.02 && Math.abs(p.longitude - longitude) < 0.02
                    );
                    name = match ? match.name : `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
                }
                set({
                    latitude,
                    longitude,
                    locationName: name,
                    isGps,
                });
            },

            detectGpsLocation: async () => {
                if (typeof window === 'undefined' || !navigator.geolocation) {
                    return null;
                }

                return new Promise((resolve) => {
                    navigator.geolocation.getCurrentPosition(
                        (pos) => {
                            const lat = pos.coords.latitude;
                            const lon = pos.coords.longitude;
                            // Check if near known preset
                            let closestName = 'My GPS Location';
                            let minDist = Infinity;
                            for (const p of CAMEROON_PRESETS) {
                                const d = Math.hypot(p.latitude - lat, p.longitude - lon);
                                if (d < minDist) {
                                    minDist = d;
                                    if (d < 0.03) {
                                        closestName = `${p.name} (GPS)`;
                                    }
                                }
                            }

                            set({
                                latitude: lat,
                                longitude: lon,
                                locationName: closestName,
                                isGps: true,
                            });
                            resolve({ latitude: lat, longitude: lon });
                        },
                        (err) => {
                            console.warn('Geolocation error or denied:', err);
                            resolve(null);
                        },
                        { enableHighAccuracy: true, timeout: 8000 }
                    );
                });
            },

            clearLocation: () => {
                set({
                    latitude: null,
                    longitude: null,
                    locationName: 'All Cameroon',
                    isGps: false,
                });
            },
        }),
        {
            name: 'kash_web_user_location',
        }
    )
);
