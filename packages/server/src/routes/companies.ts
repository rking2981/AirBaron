import type { FastifyInstance } from "fastify";
import { db } from "../db";

export async function companiesRoutes(fastify: FastifyInstance) {
  // POST /companies — create a company for a player
  fastify.post<{
    Body: { playerId: string; name: string; startingBalance?: number; simVersion?: string };
  }>("/companies", async (request, reply) => {
    const { playerId, name, startingBalance, simVersion } = request.body;

    if (!playerId?.trim()) return reply.code(400).send({ error: "playerId is required" });
    if (!name?.trim())     return reply.code(400).send({ error: "name is required" });

    // Check player exists
    const playerResult = await db.query(
      "SELECT id FROM players WHERE id = $1",
      [playerId]
    );
    if (playerResult.rows.length === 0) {
      return reply.code(404).send({ error: "Player not found" });
    }

    // Check company name isn't taken
    const existingName = await db.query(
      "SELECT id FROM companies WHERE name = $1",
      [name.trim()]
    );
    if (existingName.rows.length > 0) {
      return reply.code(409).send({ error: "Company name already taken" });
    }

    const balance = startingBalance ?? 500000;
    const sim = simVersion ?? 'msfs2024';
    const result = await db.query(
      `INSERT INTO companies (owner_id, name, balance, sim_version)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, balance, reputation, sim_version, created_at`,
      [playerId, name.trim(), balance, sim]
    );

    const r = result.rows[0];
    return reply.code(201).send({
      id: r.id,
      name: r.name,
      balance: r.balance,
      reputation: r.reputation,
      simVersion: r.sim_version,
    });
  });

  // GET /companies/:id — fetch a company with fleet and ledger summary
  fastify.get<{
    Params: { id: string };
  }>("/companies/:id", async (request, reply) => {
    const { id } = request.params;

    const companyResult = await db.query(
      `SELECT c.id, c.name, c.balance, c.reputation, c.created_at,
              p.id as owner_id, p.username as owner_username
       FROM companies c
       JOIN players p ON p.id = c.owner_id
       WHERE c.id = $1`,
      [id]
    );
    if (companyResult.rows.length === 0) {
      return reply.code(404).send({ error: "Company not found" });
    }

    const company = companyResult.rows[0];

    // Fleet summary
    const fleetResult = await db.query(
      `SELECT a.id, a.registration_number, a.name, a.condition_percent,
              a.current_airport_icao, a.is_personal,
              d.manufacturer, d.model, d.category
       FROM aircraft a
       JOIN aircraft_definitions d ON d.id = a.definition_id
       WHERE a.company_id = $1
       ORDER BY d.manufacturer, d.model`,
      [id]
    );

    // Active jobs
    const jobsResult = await db.query(
      `SELECT j.id, j.type, j.status, j.origin_icao, j.destination_icao,
              j.payout_cash, j.weight_kg, j.expires_at
       FROM jobs j
       WHERE j.accepted_by_company_id = $1
         AND j.status IN ('accepted', 'in_progress')
       ORDER BY j.expires_at ASC`,
      [id]
    );

    return {
      id: company.id,
      name: company.name,
      balance: company.balance,
      reputation: company.reputation,
      createdAt: company.created_at,
      owner: { id: company.owner_id, username: company.owner_username },
      fleet: fleetResult.rows,
      activeJobs: jobsResult.rows,
    };
  });
}
