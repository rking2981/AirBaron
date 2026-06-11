export type AircraftCategory = "light_ga" | "heavy_ga" | "turboprop" | "regional_jet" | "airliner";

export interface AircraftDefinition {
  id: string;
  manufacturer: string;
  model: string;
  category: AircraftCategory;
  passengerCapacity: number;
  cargoCapacityKg: number;
  fuelBurnKgPerHour: number;
  rangeKm: number;
  minRunwayLengthM: number;
  cruiseSpeedKts: number;
}

export interface Aircraft {
  id: string;
  definitionId: string;
  ownerId: string;
  companyId: string | null;
  registrationNumber: string;
  name: string | null;
  currentAirportIcao: string;
  conditionPercent: number;
  isPersonal: boolean;
  leasedToCompanyRate: number | null;
  purchasedAt: Date;
}
