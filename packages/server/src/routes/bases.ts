import type { FastifyInstance } from "fastify";
import { db } from "../db";

function basePurchasePrice(runwayM: number): number {
  if (runwayM === 0)   return 25000;
  if (runwayM < 500)   return 40000;
  if (runwayM < 1000)  return 75000;
  if (runwayM < 2000)  return 150000;
  return 350000;
}

export async function basesRoutes(fastify: FastifyInstance) {

  // GET /bases/:companyId
  fastify.get<{
    Params: { companyId: string };
  }>("/bases/:companyId", async (request, reply) => {
    const { companyId } = request.params;

    const company = await db.query("SELECT id FROM companies WHERE id = $1", [companyId]);
    if (company.rows.length === 0) return reply.code(404).send({ error: "Company not found" });

    const result = await db.query(
      `SELECT b.id, b.airport_icao, b.display_name, b.has_fuel_depot,
              b.fuel_stored_kg, b.storage_capacity_kg, b.purchase_price, b.created_at,
              a.name as airport_name, a.city, a.country,
              a.longest_runway_length_m, a.surface_type, a.is_custom
       FROM bases b
       JOIN airports a ON a.icao = b.airport_icao
       WHERE b.company_id = $1
       ORDER BY b.created_at ASC`,
      [companyId]
    );

    return result.rows.map((r) => ({
      id: r.id,
      airportIcao: r.airport_icao,
      displayName: r.display_name ?? r.airport_name,
      hasFuelDepot: r.has_fuel_depot,
      fuelStoredKg: Number(r.fuel_stored_kg),
      storageCapacityKg: Number(r.storage_capacity_kg),
      purchasePrice: Number(r.purchase_price),
      createdAt: r.created_at,
      airport: {
        name: r.airport_name,
        city: r.city,
        country: r.country,
        runwayLengthM: r.longest_runway_length_m,
        surfaceType: r.surface_type,
        isCustom: r.is_custom,
      },
    }));
  });

  // POST /bases — establish a base at an airport
  fastify.post<{
    Body: { companyId: string; airportIcao: string; displayName?: string };
  }>("/bases", async (request, reply) => {
    const { companyId, airportIcao, displayName } = request.body;

    if (!companyId?.trim())    return reply.code(400).send({ error: "companyId is required" });
    if (!airportIcao?.trim())  return reply.code(400).send({ error: "airportIcao is required" });

    const icao = airportIcao.trim().toUpperCase();

    const [companyRes, airportRes] = await Promise.all([
      db.query("SELECT id, balance FROM companies WHERE id = $1", [companyId]),
      db.query("SELECT icao, longest_runway_length_m, is_custom FROM airports WHERE icao = $1", [icao]),
    ]);

    if (companyRes.rows.length === 0) return reply.code(404).send({ error: "Company not found" });
    if (airportRes.rows.length === 0) return reply.code(404).send({ error: "Airport not found" });

    const existing = await db.query(
      "SELECT id FROM bases WHERE company_id = $1 AND airport_icao = $2",
      [companyId, icao]
    );
    if (existing.rows.length > 0) {
      return reply.code(409).send({ error: "Base already exists at this airport" });
    }

    const price = basePurchasePrice(airportRes.rows[0].longest_runway_length_m);
    const balance = Number(companyRes.rows[0].balance);

    if (balance < price) {
      return reply.code(402).send({ error: `Insufficient funds — base costs $${price.toLocaleString()}` });
    }

    const client = await db.connect();
    try {
      await client.query("BEGIN");

      await client.query(
        "UPDATE companies SET balance = balance - $1 WHERE id = $2",
        [price, companyId]
      );

      await client.query(
        `INSERT INTO ledger_entries (company_id, type, amount, description)
         VALUES ($1, 'base_purchase', $2, $3)`,
        [companyId, -price, `Established base at ${icao}`]
      );

      const baseRes = await client.query(
        `INSERT INTO bases (company_id, airport_icao, display_name, purchase_price)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [companyId, icao, displayName?.trim() ?? null, price]
      );

      await client.query("COMMIT");

      const newBalance = await db.query(
        "SELECT balance FROM companies WHERE id = $1", [companyId]
      );

      return reply.code(201).send({
        baseId: baseRes.rows[0].id,
        airportIcao: icao,
        purchasePrice: price,
        newBalance: Number(newBalance.rows[0].balance),
      });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  });

  // DELETE /bases/:id — abandon a base
  fastify.delete<{
    Params: { id: string };
    Querystring: { companyId: string };
  }>("/bases/:id", async (request, reply) => {
    const { id } = request.params;
    const { companyId } = request.query;

    const base = await db.query(
      "SELECT id, company_id FROM bases WHERE id = $1",
      [id]
    );
    if (base.rows.length === 0) return reply.code(404).send({ error: "Base not found" });
    if (base.rows[0].company_id !== companyId) {
      return reply.code(403).send({ error: "Not your base" });
    }

    await db.query("DELETE FROM bases WHERE id = $1", [id]);
    return reply.code(204).send();
  });
}
