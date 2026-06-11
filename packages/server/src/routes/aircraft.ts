import type { FastifyInstance } from "fastify";
import { db } from "../db";

function generateReg(): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const rand = (n: number) => Math.floor(Math.random() * n);
  return (
    "N" +
    String(Math.floor(100 + rand(900))) +
    letters[rand(letters.length)] +
    letters[rand(letters.length)]
  );
}

export async function aircraftRoutes(fastify: FastifyInstance) {
  // GET /aircraft/definitions?category=
  fastify.get<{
    Querystring: { category?: string };
  }>("/aircraft/definitions", async (request) => {
    const { category } = request.query;
    const result = category
      ? await db.query(
          `SELECT * FROM aircraft_definitions WHERE category = $1
           ORDER BY new_price ASC`,
          [category]
        )
      : await db.query(
          `SELECT * FROM aircraft_definitions ORDER BY category, new_price ASC`
        );
    return result.rows.map((r) => ({
      id: r.id,
      manufacturer: r.manufacturer,
      model: r.model,
      icaoTypeCode: r.icao_type_code,
      simSource: r.sim_source,
      category: r.category,
      passengerCapacity: r.passenger_capacity,
      cargoCapacityKg: Number(r.cargo_capacity_kg),
      fuelBurnKgPerHour: Number(r.fuel_burn_kg_per_hour),
      rangeKm: r.range_km,
      minRunwayLengthM: r.min_runway_length_m,
      cruiseSpeedKts: r.cruise_speed_kts,
      newPrice: Number(r.new_price),
    }));
  });

  // POST /aircraft/buy
  // Body: { companyId, definitionId, homeAirportIcao }
  fastify.post<{
    Body: { companyId: string; definitionId: string; homeAirportIcao: string };
  }>("/aircraft/buy", async (request, reply) => {
    const { companyId, definitionId, homeAirportIcao } = request.body;

    if (!companyId?.trim())       return reply.code(400).send({ error: "companyId is required" });
    if (!definitionId?.trim())    return reply.code(400).send({ error: "definitionId is required" });
    if (!homeAirportIcao?.trim()) return reply.code(400).send({ error: "homeAirportIcao is required" });

    const icao = homeAirportIcao.trim().toUpperCase();

    // Validate all three exist in parallel
    const [companyRes, defRes, airportRes] = await Promise.all([
      db.query("SELECT id, name, balance FROM companies WHERE id = $1", [companyId]),
      db.query("SELECT id, manufacturer, model, new_price FROM aircraft_definitions WHERE id = $1", [definitionId]),
      db.query("SELECT icao FROM airports WHERE icao = $1", [icao]),
    ]);

    if (companyRes.rows.length === 0)  return reply.code(404).send({ error: "Company not found" });
    if (defRes.rows.length === 0)      return reply.code(404).send({ error: "Aircraft definition not found" });
    if (airportRes.rows.length === 0)  return reply.code(404).send({ error: "Airport not found" });

    const company = companyRes.rows[0];
    const def = defRes.rows[0];
    const price = Number(def.new_price);

    if (Number(company.balance) < price) {
      return reply.code(402).send({ error: "Insufficient company funds" });
    }

    // Generate a unique registration number
    let reg = generateReg();
    let attempts = 0;
    while (attempts < 20) {
      const conflict = await db.query(
        "SELECT id FROM aircraft WHERE registration_number = $1",
        [reg]
      );
      if (conflict.rows.length === 0) break;
      reg = generateReg();
      attempts++;
    }

    // Deduct balance and insert aircraft in a transaction
    const client = await db.connect();
    try {
      await client.query("BEGIN");

      await client.query(
        "UPDATE companies SET balance = balance - $1 WHERE id = $2",
        [price, companyId]
      );

      await client.query(
        `INSERT INTO ledger_entries (company_id, type, amount, description)
         VALUES ($1, 'aircraft_purchase', $2, $3)`,
        [companyId, -price, `Purchased ${def.manufacturer} ${def.model} (${reg})`]
      );

      // Get owner_id from company
      const ownerRes = await client.query(
        "SELECT owner_id FROM companies WHERE id = $1",
        [companyId]
      );
      const ownerId = ownerRes.rows[0].owner_id;

      const aircraftRes = await client.query(
        `INSERT INTO aircraft
           (definition_id, owner_id, company_id, registration_number,
            current_airport_icao, is_personal)
         VALUES ($1, $2, $3, $4, $5, false)
         RETURNING id, registration_number`,
        [definitionId, ownerId, companyId, reg, icao]
      );

      await client.query("COMMIT");

      const newAircraft = aircraftRes.rows[0];

      // Return updated balance alongside new aircraft
      const updatedCompany = await db.query(
        "SELECT balance FROM companies WHERE id = $1",
        [companyId]
      );

      return reply.code(201).send({
        aircraft: {
          id: newAircraft.id,
          registrationNumber: newAircraft.registration_number,
          manufacturer: def.manufacturer,
          model: def.model,
          currentAirportIcao: icao,
          conditionPercent: 100,
        },
        newBalance: Number(updatedCompany.rows[0].balance),
      });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  });

  // GET /aircraft/fleet/:companyId
  fastify.get<{
    Params: { companyId: string };
  }>("/aircraft/fleet/:companyId", async (request, reply) => {
    const { companyId } = request.params;

    const result = await db.query(
      `SELECT a.id, a.registration_number, a.name, a.condition_percent,
              a.current_airport_icao, a.is_personal, a.purchased_at,
              d.manufacturer, d.model, d.category,
              d.cargo_capacity_kg, d.passenger_capacity,
              d.cruise_speed_kts, d.range_km, d.fuel_burn_kg_per_hour
       FROM aircraft a
       JOIN aircraft_definitions d ON d.id = a.definition_id
       WHERE a.company_id = $1
       ORDER BY d.category, d.manufacturer, d.model`,
      [companyId]
    );

    if (result.rows.length === 0) {
      const company = await db.query("SELECT id FROM companies WHERE id = $1", [companyId]);
      if (company.rows.length === 0) return reply.code(404).send({ error: "Company not found" });
    }

    return result.rows.map((r) => ({
      id: r.id,
      registrationNumber: r.registration_number,
      name: r.name,
      conditionPercent: r.condition_percent,
      currentAirportIcao: r.current_airport_icao,
      isPersonal: r.is_personal,
      purchasedAt: r.purchased_at,
      manufacturer: r.manufacturer,
      model: r.model,
      category: r.category,
      cargoCapacityKg: Number(r.cargo_capacity_kg),
      passengerCapacity: r.passenger_capacity,
      cruiseSpeedKts: r.cruise_speed_kts,
      rangeKm: r.range_km,
      fuelBurnKgPerHour: Number(r.fuel_burn_kg_per_hour),
    }));
  });
}
