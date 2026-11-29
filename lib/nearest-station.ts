// 現在地から最寄りの駅を探すための純粋関数群。
import { STATION_LOCATIONS, type StationLocation } from "./subway/station-locations.generated";

export type NearestStation = {
  station: string;
  distanceMeters: number;
};

const EARTH_RADIUS_METERS = 6371000;

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

/** 2点間の直線距離（メートル）。 */
export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
}

/** 座標を持つ駅の中で、現在地に最も近い駅を返す。候補が無ければ null。 */
export function findNearestStation(
  latitude: number,
  longitude: number,
  locations: Readonly<Record<string, StationLocation>> = STATION_LOCATIONS,
): NearestStation | null {
  let best: NearestStation | null = null;
  for (const [station, location] of Object.entries(locations)) {
    const distanceMeters = haversineMeters(latitude, longitude, location.lat, location.lng);
    if (!best || distanceMeters < best.distanceMeters) {
      best = { station, distanceMeters };
    }
  }
  return best;
}
