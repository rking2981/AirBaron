export interface Airport {
  icao: string;
  name: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  elevationFt: number;
  longestRunwayLengthM: number;
  isCustom: boolean;
}
