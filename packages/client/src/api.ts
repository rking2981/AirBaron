const BASE = "http://localhost:3001";

export interface Company {
  id: string;
  name: string;
  balance: number;
  reputation: number;
  simVersion?: string;
  playerName?: string;
}

export interface Player {
  id: string;
  username: string;
  email: string;
  displayName: string;
  personalBalance: number;
  currentAirportIcao: string | null;
  company: Company | null;
}

export async function registerPlayer(username: string, email: string, displayName: string): Promise<Player> {
  const res = await fetch(`${BASE}/players`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, displayName }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json();
}

export async function getPlayer(id: string): Promise<Player> {
  const res = await fetch(`${BASE}/players/${id}`);
  if (!res.ok) throw new Error("Player not found");
  return res.json();
}

export async function fetchPlayerCompanies(playerId: string): Promise<Company[]> {
  const res = await fetch(`${BASE}/players/${playerId}/companies`);
  if (!res.ok) throw new Error("Failed to fetch companies");
  return res.json();
}

export async function createCompany(playerId: string, name: string, startingBalance?: number, simVersion?: string): Promise<Company> {
  const res = await fetch(`${BASE}/companies`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId, name, startingBalance, simVersion }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json();
}

export interface AircraftDefinition {
  id: string;
  manufacturer: string;
  model: string;
  icaoTypeCode: string;
  simSource: "msfs2020" | "msfs2024" | "both" | null;
  category: "light_ga" | "heavy_ga" | "turboprop" | "regional_jet" | "airliner" | "helicopter";
  passengerCapacity: number;
  cargoCapacityKg: number;
  fuelBurnKgPerHour: number;
  rangeKm: number;
  minRunwayLengthM: number;
  cruiseSpeedKts: number;
  newPrice: number;
}

export interface FleetAircraft {
  id: string;
  registrationNumber: string;
  name: string | null;
  conditionPercent: number;
  currentAirportIcao: string;
  isPersonal: boolean;
  purchasedAt: string;
  manufacturer: string;
  model: string;
  category: string;
  cargoCapacityKg: number;
  passengerCapacity: number;
  cruiseSpeedKts: number;
  rangeKm: number;
  fuelBurnKgPerHour: number;
}

export async function fetchAircraftDefinitions(category?: string): Promise<AircraftDefinition[]> {
  const url = category
    ? `${BASE}/aircraft/definitions?category=${encodeURIComponent(category)}`
    : `${BASE}/aircraft/definitions`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch aircraft catalogue");
  return res.json();
}

export async function buyAircraft(
  companyId: string,
  definitionId: string,
  homeAirportIcao: string
): Promise<{ aircraft: FleetAircraft; newBalance: number }> {
  const res = await fetch(`${BASE}/aircraft/buy`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ companyId, definitionId, homeAirportIcao }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json();
}

export async function fetchFleet(companyId: string): Promise<FleetAircraft[]> {
  const res = await fetch(`${BASE}/aircraft/fleet/${companyId}`);
  if (!res.ok) throw new Error("Failed to fetch fleet");
  return res.json();
}

export interface CargoJob {
  id: string;
  type: string;
  cargoType: string;
  origin: { icao: string; name: string; city: string; country: string; lat: number; lon: number };
  destination: { icao: string; name: string; city: string; country: string; lat: number; lon: number };
  distanceKm: number;
  weightKg: number;
  payoutCash: number;
  expiresAt: string;
}

export interface AirportSearchResult {
  icao: string;
  name: string;
  city: string;
  country: string;
  runwayLengthM: number;
  surfaceType: string;
  isCustom: boolean;
}

export interface CustomLocation {
  icao: string;
  name: string;
  latitude: number;
  longitude: number;
  elevationFt: number;
  runwayLengthM: number;
  surfaceType: string;
  createdByPlayerId: string;
  creatorName: string;
  isOwner: boolean;
}

export interface Base {
  id: string;
  airportIcao: string;
  displayName: string;
  hasFuelDepot: boolean;
  fuelStoredKg: number;
  storageCapacityKg: number;
  purchasePrice: number;
  createdAt: string;
  airport: {
    name: string;
    city: string;
    country: string;
    runwayLengthM: number;
    surfaceType: string;
    isCustom: boolean;
  };
}

export async function searchAirports(q: string): Promise<AirportSearchResult[]> {
  const res = await fetch(`${BASE}/airports/search?q=${encodeURIComponent(q)}`);
  if (!res.ok) return [];
  return res.json();
}

export async function createCustomLocation(data: {
  playerId: string;
  code: string;
  name: string;
  latitude: number;
  longitude: number;
  elevationFt: number;
  runwayLengthM: number;
  surfaceType: string;
}): Promise<CustomLocation> {
  const res = await fetch(`${BASE}/airports/custom`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json();
}

export async function fetchCustomLocations(playerId?: string): Promise<CustomLocation[]> {
  const url = playerId
    ? `${BASE}/airports/custom?playerId=${playerId}`
    : `${BASE}/airports/custom`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch custom locations");
  return res.json();
}

export async function deleteCustomLocation(icao: string, playerId: string): Promise<void> {
  const res = await fetch(`${BASE}/airports/custom/${icao}?playerId=${playerId}`, { method: "DELETE" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? res.statusText);
  }
}

export async function fetchBases(companyId: string): Promise<Base[]> {
  const res = await fetch(`${BASE}/bases/${companyId}`);
  if (!res.ok) throw new Error("Failed to fetch bases");
  return res.json();
}

export async function establishBase(
  companyId: string,
  airportIcao: string,
  displayName?: string
): Promise<{ baseId: string; airportIcao: string; purchasePrice: number; newBalance: number }> {
  const res = await fetch(`${BASE}/bases`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ companyId, airportIcao, displayName }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json();
}

export async function abandonBase(baseId: string, companyId: string): Promise<void> {
  const res = await fetch(`${BASE}/bases/${baseId}?companyId=${companyId}`, { method: "DELETE" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? res.statusText);
  }
}

export async function fetchJobs(icao: string): Promise<CargoJob[]> {
  const res = await fetch(`${BASE}/jobs?icao=${icao}`);
  if (!res.ok) throw new Error(`Failed to fetch jobs: ${res.statusText}`);
  return res.json();
}

export async function fetchProximityJobs(companyId: string): Promise<CargoJob[]> {
  const res = await fetch(`${BASE}/jobs/proximity?companyId=${companyId}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).error ?? res.statusText);
  }
  return res.json();
}
