import type { FastifyInstance } from "fastify";
import { db } from "../db";

// Haversine distance in km between two lat/lon points
function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Payout based on weight with a small distance incentive.
// Base: $1.20–$2.50 per kg. Distance kicker: $0.002 per kg·km.
// Example: 1370 kg, 366 km → ~$1.85/kg base + $0.73/kg dist = ~$3,500
function calcPayout(distKm: number, weightKg: number): number {
  const baseRatePerKg = 1.20 + Math.random() * 1.30;   // $1.20–$2.50/kg
  const distKicker    = 0.002 * distKm;                 // $0–$1.00/kg for 0–500 km
  return Math.round(weightKg * (baseRatePerKg + distKicker));
}

// Expiry windows in hours by cargo type
const CARGO_EXPIRY_HOURS: Record<string, number> = {
  // Ultra-perishable (2–6h)
  "Newspapers":           2,
  "Fresh Flowers":        4,
  "Live Poultry":         4,
  "Ice":                  4,
  "Live Fish":            4,
  "Day-Old Chicks":       6,
  "Fresh Seafood":        6,
  "Blood Products":       6,
  "Donor Organs":         4,
  "Ice Cream":            4,
  // Perishable (8–16h)
  "Fresh Fruit":          8,
  "Vegetables":           8,
  "Dairy Products":       8,
  "Bakery Goods":         8,
  "Fresh Bread":          8,
  "Frozen Turkeys":       8,
  "Medical Supplies":     8,
  "Pharmaceuticals":      8,
  "Vaccines":             8,
  "Oysters":              8,
  "Lobsters":            10,
  "Potatoes":            12,
  "Meat Products":       12,
  "Sheep":               12,
  "Cattle":              12,
  "Pigs":                12,
  "Horses":              16,
  "Christmas Trees":     16,
  "Tinsel":              16,
  "Sleigh Bells":        16,
  "Easter Eggs":         16,
  "Fireworks":           16,
  "Tropical Fish":       12,
  "Exotic Birds":        16,
  "Sour Cream":           8,
  "Sun Cream":           24,
  "Frozen Food":          8,
  "Baby Food":           16,
  // General consumer (24–48h)
  "Books":               24,
  "Magazines":           24,
  "Clothing":            24,
  "Shoes":               24,
  "Electronics":         24,
  "Battery Packs":       24,
  "Computer Parts":      24,
  "Mobile Phones":       24,
  "Mail & Parcels":      24,
  "Express Courier":     12,
  "Gifts & Novelties":   24,
  "Toys & Games":        36,
  "Baby Toys":           36,
  "Sporting Goods":      36,
  "Bicycles":            36,
  "Musical Instruments": 36,
  "Furniture":           36,
  "Mattresses":          36,
  "Carpets & Rugs":      36,
  "Glass":               36,
  "Ceramics":            36,
  "Cleaning Products":   36,
  "Household Supplies":  36,
  "Cosmetics":           36,
  "Perfumes":            36,
  "Vitamins":            36,
  "Pet Food":            36,
  "Animal Feed":         36,
  "Luggage":             36,
  "Office Supplies":     48,
  "Stationery":          48,
  "Coffee":              48,
  "Tea":                 48,
  "Cocoa Beans":         48,
  "Spices":              48,
  "Wine":                48,
  "Beer":                48,
  "Spirits":             48,
  "Tobacco":             48,
  "Cigars":              48,
  "Chocolate":           48,
  "Confectionery":       48,
  "Snack Foods":         48,
  "Chips":               48,
  "Cooking Oil":         48,
  "Sugar":               48,
  "Rice":                48,
  "Wheat":               48,
  "Corn":                48,
  "Cotton":              48,
  "Wool":                48,
  "Leather Goods":       48,
  "Rubber Products":     48,
  "Plastic Goods":       48,
  "Plastics":            48,
  "Paper Products":      48,
  "Printed Materials":   48,
  "Photographic Equipment": 48,
  "Medical Equipment":   48,
  "Laboratory Supplies": 48,
  "Scientific Instruments": 48,
  // Industrial / heavy (48–96h)
  "Auto Parts":          48,
  "Machined Parts":      48,
  "Engine Parts":        48,
  "Tires":               48,
  "Chemicals":           48,
  "Fertilizers":         48,
  "Pesticides":          48,
  "Paint":               48,
  "Industrial Tools":    48,
  "Power Tools":         48,
  "Electrical Components": 48,
  "Solar Panels":        48,
  "Aircraft Parts":      72,
  "Ammunition":          72,
  "Weapons":             72,
  "Satellites":          72,
  "Drilling Equipment":  72,
  "Mining Equipment":    72,
  "Agricultural Machinery": 72,
  "Construction Materials": 72,
  "Steel Beams":         72,
  "Pipes & Tubing":      72,
  "Cable & Wire":        72,
  "Hydraulic Equipment": 72,
  "Pumps & Compressors": 72,
  "Generators":          72,
  "Transformers":        72,
  "Machinery":           96,
  "Heavy Equipment":     96,
  "Turbine Parts":       96,
  "Reactor Components":  96,
  "Spacecraft Parts":    96,
  // Valuables & precious
  "Gold Bullion":        24,
  "Diamonds":            24,
  "Precious Gems":       24,
  "Precious Metals":     24,
  "Currency":            24,
  "Artwork":             48,
  "Antiques":            48,
  "Watches":             36,
  "Jewelry":             36,
};

function expiryForCargo(cargoType: string): Date {
  const hours = CARGO_EXPIRY_HOURS[cargoType] ?? 24;
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

const CARGO_TYPES = Object.keys(CARGO_EXPIRY_HOURS);

export const POOL_TARGET = 20;

// Generates enough jobs to bring an airport back up to POOL_TARGET.
// liveCount is the number of jobs already live — pass it in to avoid a
// redundant COUNT query when the scheduler already knows the value.
export async function replenishAirport(icao: string, liveCount?: number) {
  const originResult = await db.query(
    "SELECT icao, name, city, country, latitude, longitude FROM airports WHERE icao = $1",
    [icao.toUpperCase()]
  );
  if (originResult.rows.length === 0) return;
  const origin = originResult.rows[0];

  if (liveCount === undefined) {
    const countResult = await db.query(
      `SELECT COUNT(*) FROM jobs
       WHERE origin_icao = $1 AND status = 'available' AND expires_at > NOW()`,
      [origin.icao]
    );
    liveCount = parseInt(countResult.rows[0].count);
  }

  const toGenerate = POOL_TARGET - liveCount;
  if (toGenerate <= 0) return;

  const degRadius = 500 / 111;
  const nearbyResult = await db.query(
    `SELECT icao, latitude, longitude
     FROM airports
     WHERE icao != $1
       AND latitude  BETWEEN $2 AND $3
       AND longitude BETWEEN $4 AND $5
     ORDER BY RANDOM()
     LIMIT 200`,
    [
      origin.icao,
      origin.latitude - degRadius,
      origin.latitude + degRadius,
      origin.longitude - degRadius,
      origin.longitude + degRadius,
    ]
  );

  const nearby = nearbyResult.rows.filter((a) => {
    const d = distanceKm(origin.latitude, origin.longitude, a.latitude, a.longitude);
    return d >= 50 && d <= 500;
  });

  const insertCount = Math.min(toGenerate, nearby.length);
  for (let i = 0; i < insertCount; i++) {
    const dest = nearby[Math.floor(Math.random() * nearby.length)];
    const dist = distanceKm(origin.latitude, origin.longitude, dest.latitude, dest.longitude);
    const weightKg = Math.round((50 + Math.random() * 1950) / 10) * 10;
    const payout = calcPayout(dist, weightKg);
    const cargoType = CARGO_TYPES[Math.floor(Math.random() * CARGO_TYPES.length)];
    const expiresAt = expiryForCargo(cargoType);

    await db.query(
      `INSERT INTO jobs
         (type, status, origin_icao, destination_icao, payout_cash, payout_reputation, weight_kg, expires_at, cargo_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      ["cargo", "available", origin.icao, dest.icao, payout, 1, weightKg, expiresAt, cargoType]
    );
  }
}

const JOB_COLUMNS = `
  j.id, j.type, j.cargo_type, j.weight_kg, j.payout_cash, j.expires_at,
  j.origin_icao, j.destination_icao,
  o.name as origin_name, o.city as origin_city, o.country as origin_country,
  o.latitude as origin_lat, o.longitude as origin_lon,
  d.name as dest_name, d.city as dest_city, d.country as dest_country,
  d.latitude as dest_lat, d.longitude as dest_lon
`;

function mapJob(j: any) {
  return {
    id: j.id,
    type: j.type,
    cargoType: j.cargo_type ?? j.type,
    origin:      { icao: j.origin_icao, name: j.origin_name, city: j.origin_city, country: j.origin_country, lat: j.origin_lat, lon: j.origin_lon },
    destination: { icao: j.destination_icao, name: j.dest_name, city: j.dest_city, country: j.dest_country, lat: j.dest_lat, lon: j.dest_lon },
    distanceKm: Math.round(distanceKm(j.origin_lat, j.origin_lon, j.dest_lat, j.dest_lon)),
    weightKg: j.weight_kg,
    payoutCash: j.payout_cash,
    expiresAt: j.expires_at,
  };
}

export async function jobsRoutes(fastify: FastifyInstance) {

  // GET /jobs/proximity?companyId=  — jobs near any of the company's bases (within 500km)
  // Also seeds job pools at each base airport on demand.
  fastify.get<{
    Querystring: { companyId: string };
  }>("/jobs/proximity", async (request, reply) => {
    const { companyId } = request.query;
    if (!companyId) return reply.code(400).send({ error: "companyId is required" });

    // Get all bases for this company with their airport coordinates
    const basesResult = await db.query(
      `SELECT a.icao, a.latitude, a.longitude
       FROM bases b
       JOIN airports a ON a.icao = b.airport_icao
       WHERE b.company_id = $1`,
      [companyId]
    );

    if (basesResult.rows.length === 0) {
      return reply.code(404).send({ error: "No bases found for this company" });
    }

    // Ensure each base airport has a healthy job pool
    await Promise.all(basesResult.rows.map((b: any) => replenishAirport(b.icao)));

    // Build bounding boxes for all bases (500km radius)
    const degRadius = 500 / 111;
    const conditions = basesResult.rows.map((_: any, i: number) => {
      const latMin = `$${i * 4 + 1}`;
      const latMax = `$${i * 4 + 2}`;
      const lonMin = `$${i * 4 + 3}`;
      const lonMax = `$${i * 4 + 4}`;
      return `(o.latitude BETWEEN ${latMin} AND ${latMax} AND o.longitude BETWEEN ${lonMin} AND ${lonMax})
           OR (d.latitude BETWEEN ${latMin} AND ${latMax} AND d.longitude BETWEEN ${lonMin} AND ${lonMax})`;
    });

    const params: number[] = [];
    basesResult.rows.forEach((b: any) => {
      params.push(b.latitude - degRadius, b.latitude + degRadius, b.longitude - degRadius, b.longitude + degRadius);
    });

    const jobsResult = await db.query(
      `SELECT ${JOB_COLUMNS}
       FROM jobs j
       JOIN airports o ON o.icao = j.origin_icao
       JOIN airports d ON d.icao = j.destination_icao
       WHERE j.status = 'available'
         AND j.expires_at > NOW()
         AND (${conditions.join(" OR ")})
       ORDER BY j.origin_icao ASC
       LIMIT 200`,
      params
    );

    return jobsResult.rows.map(mapJob);
  });

  // GET /jobs?icao=EGLL — kept for backwards compatibility / single-airport lookup
  fastify.get<{
    Querystring: { icao: string };
  }>("/jobs", async (request, reply) => {
    const { icao } = request.query;
    if (!icao) return reply.code(400).send({ error: "icao is required" });

    const originResult = await db.query(
      "SELECT icao, latitude, longitude FROM airports WHERE icao = $1",
      [icao.toUpperCase()]
    );
    if (originResult.rows.length === 0) return reply.code(404).send({ error: "Airport not found" });

    await replenishAirport(icao.toUpperCase());

    const jobsResult = await db.query(
      `SELECT ${JOB_COLUMNS}
       FROM jobs j
       JOIN airports o ON o.icao = j.origin_icao
       JOIN airports d ON d.icao = j.destination_icao
       WHERE j.origin_icao = $1
         AND j.status = 'available'
         AND j.expires_at > NOW()
       ORDER BY j.payout_cash DESC
       LIMIT 50`,
      [icao.toUpperCase()]
    );

    return jobsResult.rows.map(mapJob);
  });
}
