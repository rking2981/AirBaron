import "dotenv/config";
import { Pool } from "pg";

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

interface AircraftRow {
  manufacturer: string;
  model: string;
  icaoTypeCode: string;
  category: "light_ga" | "heavy_ga" | "turboprop" | "regional_jet" | "airliner" | "helicopter";
  passengerCapacity: number;
  cargoCapacityKg: number;
  fuelBurnKgPerHour: number;
  rangeKm: number;
  minRunwayLengthM: number;
  cruiseSpeedKts: number;
  newPrice: number;
  simSource: "msfs2020" | "msfs2024" | "both";
}

// Specs sourced from Wikipedia infoboxes where available.
// Fuel burn kept from prior research where Wikipedia had no figure.
const aircraft: AircraftRow[] = [

  // ── Light GA ────────────────────────────────────────────────────────────────
  {
    manufacturer: "Cessna", model: "152",
    icaoTypeCode: "C152", category: "light_ga",
    passengerCapacity: 1, cargoCapacityKg: 30,
    fuelBurnKgPerHour: 16, rangeKm: 768,
    minRunwayLengthM: 283, cruiseSpeedKts: 107,
    newPrice: 95000, simSource: "both",
  },
  {
    manufacturer: "Cessna", model: "172 Skyhawk",
    icaoTypeCode: "C172", category: "light_ga",
    passengerCapacity: 3, cargoCapacityKg: 54,
    fuelBurnKgPerHour: 24, rangeKm: 1289,
    minRunwayLengthM: 271, cruiseSpeedKts: 122,
    newPrice: 350000, simSource: "both",
  },
  {
    manufacturer: "Cirrus", model: "SR22",
    icaoTypeCode: "SR22", category: "light_ga",
    passengerCapacity: 3, cargoCapacityKg: 110,
    fuelBurnKgPerHour: 38, rangeKm: 1943,
    minRunwayLengthM: 448, cruiseSpeedKts: 183,
    newPrice: 844900, simSource: "both",
  },
  {
    manufacturer: "Diamond", model: "DA40 NG",
    icaoTypeCode: "DA40", category: "light_ga",
    passengerCapacity: 3, cargoCapacityKg: 80,
    fuelBurnKgPerHour: 22, rangeKm: 1341,
    minRunwayLengthM: 490, cruiseSpeedKts: 151,
    newPrice: 280000, simSource: "msfs2020",
  },
  {
    manufacturer: "Diamond", model: "DA62",
    icaoTypeCode: "DA62", category: "heavy_ga",
    passengerCapacity: 6, cargoCapacityKg: 180,
    fuelBurnKgPerHour: 36, rangeKm: 2380,
    minRunwayLengthM: 750, cruiseSpeedKts: 171,
    newPrice: 680000, simSource: "both",
  },
  {
    manufacturer: "Aviat", model: "Pitts Special S2S",
    icaoTypeCode: "PTS2", category: "light_ga",
    passengerCapacity: 0, cargoCapacityKg: 10,
    fuelBurnKgPerHour: 36, rangeKm: 513,
    minRunwayLengthM: 150, cruiseSpeedKts: 152,
    newPrice: 140000, simSource: "msfs2020",
  },
  {
    manufacturer: "CubCrafters", model: "XCub",
    icaoTypeCode: "CCX", category: "light_ga",
    passengerCapacity: 1, cargoCapacityKg: 492,
    fuelBurnKgPerHour: 18, rangeKm: 1300,
    minRunwayLengthM: 52, cruiseSpeedKts: 126,
    newPrice: 195000, simSource: "msfs2020",
  },
  {
    manufacturer: "ICON", model: "A5",
    icaoTypeCode: "ICON", category: "light_ga",
    passengerCapacity: 1, cargoCapacityKg: 25,
    fuelBurnKgPerHour: 22, rangeKm: 791,
    minRunwayLengthM: 0, cruiseSpeedKts: 95,
    newPrice: 269000, simSource: "msfs2020",
  },
  {
    manufacturer: "Robin", model: "DR400/140 Cadet",
    icaoTypeCode: "DR40", category: "light_ga",
    passengerCapacity: 2, cargoCapacityKg: 70,
    fuelBurnKgPerHour: 24, rangeKm: 860,
    minRunwayLengthM: 300, cruiseSpeedKts: 116,
    newPrice: 160000, simSource: "msfs2020",
  },

  // ── Heavy GA ─────────────────────────────────────────────────────────────────
  {
    manufacturer: "Cessna", model: "206H Stationair",
    icaoTypeCode: "C206", category: "heavy_ga",
    passengerCapacity: 5, cargoCapacityKg: 430,
    fuelBurnKgPerHour: 55, rangeKm: 1350,
    minRunwayLengthM: 326, cruiseSpeedKts: 142,
    newPrice: 580000, simSource: "msfs2024",
  },
  {
    manufacturer: "Beechcraft", model: "Bonanza G36",
    icaoTypeCode: "BE36", category: "light_ga",
    passengerCapacity: 5, cargoCapacityKg: 140,
    fuelBurnKgPerHour: 45, rangeKm: 1326,
    minRunwayLengthM: 375, cruiseSpeedKts: 176,
    newPrice: 950000, simSource: "both",
  },
  {
    manufacturer: "Beechcraft", model: "Baron G58",
    icaoTypeCode: "BE58", category: "heavy_ga",
    passengerCapacity: 5, cargoCapacityKg: 280,
    fuelBurnKgPerHour: 95, rangeKm: 1869,
    minRunwayLengthM: 511, cruiseSpeedKts: 200,
    newPrice: 1350000, simSource: "both",
  },
  {
    manufacturer: "Cessna", model: "404 Titan",
    icaoTypeCode: "C404", category: "heavy_ga",
    passengerCapacity: 8, cargoCapacityKg: 850,
    fuelBurnKgPerHour: 110, rangeKm: 3410,
    minRunwayLengthM: 721, cruiseSpeedKts: 163,
    newPrice: 420000, simSource: "msfs2024",
  },
  {
    manufacturer: "Douglas", model: "DC-3",
    icaoTypeCode: "DC3", category: "heavy_ga",
    passengerCapacity: 28, cargoCapacityKg: 2700,
    fuelBurnKgPerHour: 285, rangeKm: 2540,
    minRunwayLengthM: 520, cruiseSpeedKts: 183,
    newPrice: 1200000, simSource: "msfs2024",
  },
  {
    manufacturer: "Boeing", model: "307 Stratoliner",
    icaoTypeCode: "B307", category: "heavy_ga",
    passengerCapacity: 33, cargoCapacityKg: 2990,
    fuelBurnKgPerHour: 380, rangeKm: 4000,
    minRunwayLengthM: 900, cruiseSpeedKts: 191,
    newPrice: 2200000, simSource: "msfs2024",
  },

  // ── Turboprop ────────────────────────────────────────────────────────────────
  {
    manufacturer: "Cessna", model: "208B Grand Caravan EX",
    icaoTypeCode: "C208", category: "turboprop",
    passengerCapacity: 9, cargoCapacityKg: 1134,
    fuelBurnKgPerHour: 120, rangeKm: 1785,
    minRunwayLengthM: 660, cruiseSpeedKts: 186,
    newPrice: 2610000, simSource: "both",
  },
  {
    manufacturer: "Cessna", model: "408 SkyCourier",
    icaoTypeCode: "C408", category: "turboprop",
    passengerCapacity: 19, cargoCapacityKg: 2722,
    fuelBurnKgPerHour: 185, rangeKm: 715,
    minRunwayLengthM: 1116, cruiseSpeedKts: 210,
    newPrice: 8350000, simSource: "msfs2024",
  },
  {
    manufacturer: "Beechcraft", model: "King Air C90 GTX",
    icaoTypeCode: "C90GT", category: "turboprop",
    passengerCapacity: 7, cargoCapacityKg: 700,
    fuelBurnKgPerHour: 200, rangeKm: 2446,
    minRunwayLengthM: 739, cruiseSpeedKts: 226,
    newPrice: 4200000, simSource: "msfs2024",
  },
  {
    manufacturer: "Beechcraft", model: "King Air 350i",
    icaoTypeCode: "B350", category: "turboprop",
    passengerCapacity: 11, cargoCapacityKg: 2334,
    fuelBurnKgPerHour: 228, rangeKm: 3345,
    minRunwayLengthM: 1006, cruiseSpeedKts: 312,
    newPrice: 7755000, simSource: "both",
  },
  {
    manufacturer: "Daher", model: "TBM 930",
    icaoTypeCode: "TBM9", category: "turboprop",
    passengerCapacity: 5, cargoCapacityKg: 350,
    fuelBurnKgPerHour: 166, rangeKm: 3304,
    minRunwayLengthM: 726, cruiseSpeedKts: 330,
    newPrice: 4100000, simSource: "both",
  },
  {
    manufacturer: "Pilatus", model: "PC-12 NGX",
    icaoTypeCode: "PC12", category: "turboprop",
    passengerCapacity: 9, cargoCapacityKg: 1300,
    fuelBurnKgPerHour: 200, rangeKm: 3417,
    minRunwayLengthM: 793, cruiseSpeedKts: 285,
    newPrice: 4390000, simSource: "both",
  },
  {
    manufacturer: "ATR", model: "42-600",
    icaoTypeCode: "AT46", category: "turboprop",
    passengerCapacity: 48, cargoCapacityKg: 5150,
    fuelBurnKgPerHour: 650, rangeKm: 1345,
    minRunwayLengthM: 1040, cruiseSpeedKts: 300,
    newPrice: 22000000, simSource: "msfs2024",
  },
  {
    manufacturer: "ATR", model: "72-600",
    icaoTypeCode: "AT76", category: "turboprop",
    passengerCapacity: 72, cargoCapacityKg: 7550,
    fuelBurnKgPerHour: 880, rangeKm: 1404,
    minRunwayLengthM: 1279, cruiseSpeedKts: 275,
    newPrice: 26000000, simSource: "msfs2024",
  },
  {
    manufacturer: "De Havilland", model: "DHC-6 Twin Otter",
    icaoTypeCode: "DHC6", category: "turboprop",
    passengerCapacity: 19, cargoCapacityKg: 1100,
    fuelBurnKgPerHour: 212, rangeKm: 1480,
    minRunwayLengthM: 370, cruiseSpeedKts: 182,
    newPrice: 7250000, simSource: "msfs2024",
  },
  {
    manufacturer: "Saab", model: "340B",
    icaoTypeCode: "SF34", category: "turboprop",
    passengerCapacity: 34, cargoCapacityKg: 3400,
    fuelBurnKgPerHour: 600, rangeKm: 1350,
    minRunwayLengthM: 1285, cruiseSpeedKts: 283,
    newPrice: 8000000, simSource: "msfs2024",
  },
  {
    manufacturer: "Short", model: "SC.7 Skyvan",
    icaoTypeCode: "SC7", category: "turboprop",
    passengerCapacity: 19, cargoCapacityKg: 2200,
    fuelBurnKgPerHour: 320, rangeKm: 1115,
    minRunwayLengthM: 482, cruiseSpeedKts: 150,
    newPrice: 1800000, simSource: "msfs2024",
  },

  // ── Regional Jet ─────────────────────────────────────────────────────────────
  {
    manufacturer: "Cirrus", model: "Vision SF50",
    icaoTypeCode: "SF50", category: "regional_jet",
    passengerCapacity: 6, cargoCapacityKg: 602,
    fuelBurnKgPerHour: 210, rangeKm: 2222,
    minRunwayLengthM: 621, cruiseSpeedKts: 300,
    newPrice: 2380000, simSource: "msfs2024",
  },
  {
    manufacturer: "Cessna", model: "Citation CJ4",
    icaoTypeCode: "C25A", category: "regional_jet",
    passengerCapacity: 10, cargoCapacityKg: 1007,
    fuelBurnKgPerHour: 488, rangeKm: 4010,
    minRunwayLengthM: 1039, cruiseSpeedKts: 451,
    newPrice: 11855000, simSource: "both",
  },
  {
    manufacturer: "Cessna", model: "Citation Longitude",
    icaoTypeCode: "C700", category: "regional_jet",
    passengerCapacity: 12, cargoCapacityKg: 730,
    fuelBurnKgPerHour: 748, rangeKm: 6482,
    minRunwayLengthM: 1466, cruiseSpeedKts: 483,
    newPrice: 29995000, simSource: "both",
  },
  {
    manufacturer: "Pilatus", model: "PC-24",
    icaoTypeCode: "PC24", category: "regional_jet",
    passengerCapacity: 10, cargoCapacityKg: 1406,
    fuelBurnKgPerHour: 390, rangeKm: 3700,
    minRunwayLengthM: 942, cruiseSpeedKts: 440,
    newPrice: 12200000, simSource: "msfs2024",
  },

  // ── Airliner ──────────────────────────────────────────────────────────────────
  {
    manufacturer: "Boeing", model: "707-320C",
    icaoTypeCode: "B703", category: "airliner",
    passengerCapacity: 194, cargoCapacityKg: 35000,
    fuelBurnKgPerHour: 8200, rangeKm: 5400,
    minRunwayLengthM: 3048, cruiseSpeedKts: 502,
    newPrice: 8000000, simSource: "msfs2024",
  },
  {
    manufacturer: "Airbus", model: "A310-300",
    icaoTypeCode: "A310", category: "airliner",
    passengerCapacity: 240, cargoCapacityKg: 32000,
    fuelBurnKgPerHour: 7200, rangeKm: 9540,
    minRunwayLengthM: 2050, cruiseSpeedKts: 455,
    newPrice: 45000000, simSource: "msfs2024",
  },
  {
    manufacturer: "Airbus", model: "A320neo",
    icaoTypeCode: "A20N", category: "airliner",
    passengerCapacity: 165, cargoCapacityKg: 21000,
    fuelBurnKgPerHour: 5100, rangeKm: 6500,
    minRunwayLengthM: 1951, cruiseSpeedKts: 450,
    newPrice: 110600000, simSource: "both",
  },
  {
    manufacturer: "Airbus", model: "A321LR",
    icaoTypeCode: "A21N", category: "airliner",
    passengerCapacity: 206, cargoCapacityKg: 23000,
    fuelBurnKgPerHour: 5600, rangeKm: 7410,
    minRunwayLengthM: 2000, cruiseSpeedKts: 450,
    newPrice: 130000000, simSource: "msfs2024",
  },
  {
    manufacturer: "Airbus", model: "A330-200",
    icaoTypeCode: "A332", category: "airliner",
    passengerCapacity: 253, cargoCapacityKg: 43000,
    fuelBurnKgPerHour: 8400, rangeKm: 13400,
    minRunwayLengthM: 2770, cruiseSpeedKts: 457,
    newPrice: 238500000, simSource: "msfs2024",
  },
  {
    manufacturer: "Airbus", model: "A330-300",
    icaoTypeCode: "A333", category: "airliner",
    passengerCapacity: 277, cargoCapacityKg: 47000,
    fuelBurnKgPerHour: 8900, rangeKm: 11750,
    minRunwayLengthM: 2900, cruiseSpeedKts: 464,
    newPrice: 264000000, simSource: "msfs2024",
  },
  {
    manufacturer: "Airbus", model: "A330-743L Beluga XL",
    icaoTypeCode: "A337", category: "airliner",
    passengerCapacity: 0, cargoCapacityKg: 50500,
    fuelBurnKgPerHour: 9200, rangeKm: 4300,
    minRunwayLengthM: 2800, cruiseSpeedKts: 398,
    newPrice: 180000000, simSource: "msfs2024",
  },
  {
    manufacturer: "Boeing", model: "737 MAX 8",
    icaoTypeCode: "B38M", category: "airliner",
    passengerCapacity: 178, cargoCapacityKg: 20000,
    fuelBurnKgPerHour: 2020, rangeKm: 6500,
    minRunwayLengthM: 2500, cruiseSpeedKts: 449,
    newPrice: 121600000, simSource: "msfs2024",
  },
  {
    manufacturer: "Boeing", model: "747-8 Intercontinental",
    icaoTypeCode: "B748", category: "airliner",
    passengerCapacity: 467, cargoCapacityKg: 135000,
    fuelBurnKgPerHour: 17000, rangeKm: 14310,
    minRunwayLengthM: 3100, cruiseSpeedKts: 490,
    newPrice: 418400000, simSource: "both",
  },
  {
    manufacturer: "Boeing", model: "787-10 Dreamliner",
    icaoTypeCode: "B78X", category: "airliner",
    passengerCapacity: 336, cargoCapacityKg: 54000,
    fuelBurnKgPerHour: 6700, rangeKm: 11720,
    minRunwayLengthM: 2800, cruiseSpeedKts: 488,
    newPrice: 338400000, simSource: "both",
  },
  {
    manufacturer: "Antonov", model: "An-225 Mriya",
    icaoTypeCode: "A225", category: "airliner",
    passengerCapacity: 0, cargoCapacityKg: 253820,
    fuelBurnKgPerHour: 28000, rangeKm: 15400,
    minRunwayLengthM: 3500, cruiseSpeedKts: 430,
    newPrice: 350000000, simSource: "msfs2024",
  },

  // ── Helicopter ───────────────────────────────────────────────────────────────
  {
    manufacturer: "Airbus", model: "H225 Super Puma",
    icaoTypeCode: "H225", category: "helicopter",
    passengerCapacity: 24, cargoCapacityKg: 4500,
    fuelBurnKgPerHour: 520, rangeKm: 857,
    minRunwayLengthM: 0, cruiseSpeedKts: 141,
    newPrice: 18000000, simSource: "msfs2024",
  },
  {
    manufacturer: "Boeing", model: "CH-47D Chinook",
    icaoTypeCode: "H47", category: "helicopter",
    passengerCapacity: 33, cargoCapacityKg: 12000,
    fuelBurnKgPerHour: 960, rangeKm: 741,
    minRunwayLengthM: 0, cruiseSpeedKts: 148,
    newPrice: 32000000, simSource: "msfs2024",
  },
];

async function seed() {
  console.log(`Seeding ${aircraft.length} aircraft definitions…`);

  const keys = aircraft.map((a) => `${a.manufacturer}|${a.model}`);
  const existing = await db.query(
    `SELECT id, manufacturer, model FROM aircraft_definitions`
  );
  for (const row of existing.rows) {
    const key = `${row.manufacturer}|${row.model}`;
    if (!keys.includes(key)) {
      const inUse = await db.query(
        "SELECT 1 FROM aircraft WHERE definition_id = $1 LIMIT 1",
        [row.id]
      );
      if (inUse.rows.length === 0) {
        await db.query("DELETE FROM aircraft_definitions WHERE id = $1", [row.id]);
        console.log(`  remove  ${row.manufacturer} ${row.model}`);
      } else {
        console.log(`  keep (in use)  ${row.manufacturer} ${row.model}`);
      }
    }
  }

  for (const a of aircraft) {
    await db.query(
      `INSERT INTO aircraft_definitions
         (manufacturer, model, icao_type_code, category,
          passenger_capacity, cargo_capacity_kg,
          fuel_burn_kg_per_hour, range_km,
          min_runway_length_m, cruise_speed_kts,
          new_price, sim_source)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (manufacturer, model) DO UPDATE SET
         icao_type_code        = EXCLUDED.icao_type_code,
         category              = EXCLUDED.category,
         passenger_capacity    = EXCLUDED.passenger_capacity,
         cargo_capacity_kg     = EXCLUDED.cargo_capacity_kg,
         fuel_burn_kg_per_hour = EXCLUDED.fuel_burn_kg_per_hour,
         range_km              = EXCLUDED.range_km,
         min_runway_length_m   = EXCLUDED.min_runway_length_m,
         cruise_speed_kts      = EXCLUDED.cruise_speed_kts,
         new_price             = EXCLUDED.new_price,
         sim_source            = EXCLUDED.sim_source`,
      [
        a.manufacturer, a.model, a.icaoTypeCode, a.category,
        a.passengerCapacity, a.cargoCapacityKg,
        a.fuelBurnKgPerHour, a.rangeKm,
        a.minRunwayLengthM, a.cruiseSpeedKts,
        a.newPrice, a.simSource,
      ]
    );
    console.log(`  upsert  ${a.manufacturer} ${a.model}`);
  }

  console.log("Done.");
  await db.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
