import * as Location from 'expo-location';
import { Platform } from 'react-native';

export interface Fix {
  lat: number;
  lng: number;
  accuracy: number;
  address: string;
  mock: boolean;
  simulated: boolean;
  at: number;
}

const AREA_NAMES = [
  '100 Feet Road, Indiranagar',
  '80 Feet Road, Koramangala',
  'Whitefield Main Road',
  'HSR Layout Sector 2',
  'Outer Ring Road, Marathahalli',
  'Peenya Industrial Area',
  'Old Airport Road, Domlur',
  'Sarjapur Main Road',
];

let permissionState: 'unknown' | 'granted' | 'denied' = 'unknown';
export const getPermissionState = () => permissionState;

const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T | null> =>
  new Promise((resolve) => {
    let done = false;
    const t = setTimeout(() => {
      if (!done) {
        done = true;
        resolve(null);
      }
    }, ms);
    p.then((v) => {
      if (!done) {
        done = true;
        clearTimeout(t);
        resolve(v);
      }
    }).catch(() => {
      if (!done) {
        done = true;
        clearTimeout(t);
        resolve(null);
      }
    });
  });

const labelFor = (lat: number, lng: number, siteName?: string) => {
  const idx = Math.abs(Math.round((lat + lng) * 1000)) % AREA_NAMES.length;
  return `${AREA_NAMES[idx]}${siteName ? ` \u00b7 near ${siteName}` : ''}, Bengaluru`;
};

/**
 * Attempts a real device/browser GPS fix. If permission is denied or the
 * platform cannot resolve one quickly, a realistic simulated fix near the
 * assigned site is returned so the workflow always remains usable.
 */
export async function getFix(
  base: { lat: number; lng: number; name?: string },
  spreadM = 90
): Promise<Fix> {
  try {
    const perm = await withTimeout(Location.requestForegroundPermissionsAsync(), 6000);
    if (perm && perm.status === 'granted') {
      permissionState = 'granted';
      const pos = await withTimeout(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        7000
      );
      if (pos) {
        let address = labelFor(pos.coords.latitude, pos.coords.longitude);
        if (Platform.OS !== 'web') {
          const rg = await withTimeout(
            Location.reverseGeocodeAsync({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            }),
            4000
          );
          if (rg && rg.length) {
            const a = rg[0];
            address = [a.name, a.street, a.district, a.city, a.postalCode].filter(Boolean).join(', ');
          }
        }
        return {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.max(4, Math.round(pos.coords.accuracy ?? 20)),
          address,
          mock: (pos as unknown as { mocked?: boolean }).mocked === true,
          simulated: false,
          at: Date.now(),
        };
      }
    } else if (perm) {
      permissionState = 'denied';
    }
  } catch {
    /* fall through to simulated fix */
  }

  const deg = spreadM / 111320;
  const lat = base.lat + (Math.random() - 0.5) * deg * 2;
  const lng = base.lng + (Math.random() - 0.5) * deg * 2;
  return {
    lat,
    lng,
    accuracy: 8 + Math.floor(Math.random() * 22),
    address: labelFor(lat, lng, base.name),
    mock: false,
    simulated: true,
    at: Date.now(),
  };
}
