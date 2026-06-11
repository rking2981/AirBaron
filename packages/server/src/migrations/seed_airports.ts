import "dotenv/config";
import fs from "fs";
import path from "path";
import { Pool } from "pg";
import { parse } from "csv-parse/sync";

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const MIGRATIONS_DIR = __dirname;
const BATCH_SIZE = 500;

interface AirportRow {
  id: string;
  ident: string;
  type: string;
  name: string;
  latitude_deg: string;
  longitude_deg: string;
  elevation_ft: string;
  iso_country: string;
  municipality: string;
  icao_code: string;
}

interface RunwayRow {
  airport_ident: string;
  length_ft: string;
  closed: string;
}

async function seed() {
  console.log("Parsing airports.csv...");
  const airportsCsv = fs.readFileSync(path.join(MIGRATIONS_DIR, "airports.csv"), "utf8");
  const allAirports: AirportRow[] = parse(airportsCsv, { columns: true, skip_empty_lines: true });

  // Only airports with a real ICAO code, exclude heliports and seaplane bases
  const airports = allAirports.filter(
    (a) =>
      a.icao_code &&
      a.icao_code.trim() !== "" &&
      !["heliport", "seaplane_base", "balloonport"].includes(a.type) &&
      !isNaN(parseFloat(a.latitude_deg)) &&
      !isNaN(parseFloat(a.longitude_deg))
  );

  console.log(`  ${airports.length} airports with ICAO codes`);

  console.log("Parsing runways.csv...");
  const runwaysCsv = fs.readFileSync(path.join(MIGRATIONS_DIR, "runways.csv"), "utf8");
  const allRunways: RunwayRow[] = parse(runwaysCsv, { columns: true, skip_empty_lines: true });

  // Build a map: icao -> longest open runway in metres
  const longestRunway = new Map<string, number>();
  for (const r of allRunways) {
    if (r.closed === "1") continue;
    const lengthFt = parseFloat(r.length_ft);
    if (isNaN(lengthFt)) continue;
    const lengthM = Math.round(lengthFt * 0.3048);
    const existing = longestRunway.get(r.airport_ident) ?? 0;
    if (lengthM > existing) longestRunway.set(r.airport_ident, lengthM);
  }

  console.log("Inserting airports in batches...");
  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < airports.length; i += BATCH_SIZE) {
    const batch = airports.slice(i, i + BATCH_SIZE);
    const values: unknown[] = [];
    const placeholders: string[] = [];
    let p = 1;

    for (const a of batch) {
      const runwayM = longestRunway.get(a.ident) ?? 0;
      placeholders.push(`($${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++},$${p++})`);
      values.push(
        a.icao_code.trim(),
        a.name.trim(),
        (a.municipality ?? "").trim(),
        a.iso_country.trim(),
        parseFloat(a.latitude_deg),
        parseFloat(a.longitude_deg),
        parseInt(a.elevation_ft) || 0,
        runwayM,
        false
      );
    }

    await db.query(
      `INSERT INTO airports (icao, name, city, country, latitude, longitude, elevation_ft, longest_runway_length_m, is_custom)
       VALUES ${placeholders.join(",")}
       ON CONFLICT (icao) DO NOTHING`,
      values
    );

    inserted += batch.length;
    process.stdout.write(`\r  ${inserted} / ${airports.length}`);
  }

  console.log(`\nDone. ${inserted - skipped} airports seeded.`);
  await db.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
