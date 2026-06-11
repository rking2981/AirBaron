import type { FastifyInstance } from "fastify";
import { db } from "../db";

export async function playersRoutes(fastify: FastifyInstance) {
  // POST /players — register a new player
  fastify.post<{
    Body: { username: string; email: string; displayName?: string };
  }>("/players", async (request, reply) => {
    const { username, email, displayName } = request.body;

    if (!username?.trim()) return reply.code(400).send({ error: "username is required" });
    if (!email?.trim())    return reply.code(400).send({ error: "email is required" });

    const existing = await db.query(
      "SELECT id FROM players WHERE username = $1 OR email = $2",
      [username.trim(), email.trim()]
    );
    if (existing.rows.length > 0) {
      return reply.code(409).send({ error: "Username or email already taken" });
    }

    const result = await db.query(
      `INSERT INTO players (auth_id, username, email, display_name, personal_balance)
       VALUES ($1, $2, $3, $4, 0)
       RETURNING id, username, email, display_name, personal_balance, created_at`,
      [email.trim(), username.trim(), email.trim(), (displayName ?? username).trim()]
    );

    const row = result.rows[0];
    return reply.code(201).send({
      id: row.id,
      username: row.username,
      email: row.email,
      displayName: row.display_name,
      personalBalance: row.personal_balance,
      currentAirportIcao: null,
      company: null,
    });
  });

  // GET /players/:id/companies — fetch all companies owned by a player
  fastify.get<{
    Params: { id: string };
  }>("/players/:id/companies", async (request, reply) => {
    const { id } = request.params;
    const result = await db.query(
      `SELECT c.id, c.name, c.balance, c.reputation, c.sim_version, c.created_at,
              p.display_name
       FROM companies c
       JOIN players p ON p.id = c.owner_id
       WHERE c.owner_id = $1
       ORDER BY c.created_at ASC`,
      [id]
    );
    return result.rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      balance: r.balance,
      reputation: r.reputation,
      simVersion: r.sim_version,
      playerName: r.display_name,
      createdAt: r.created_at,
    }));
  });

  // GET /players/:id — fetch a player with their company
  fastify.get<{
    Params: { id: string };
  }>("/players/:id", async (request, reply) => {
    const { id } = request.params;

    const result = await db.query(
      `SELECT p.id, p.username, p.email, p.display_name, p.personal_balance, p.current_airport_icao, p.created_at,
              c.id as company_id, c.name as company_name, c.balance as company_balance,
              c.reputation as company_reputation, c.sim_version as company_sim_version
       FROM players p
       LEFT JOIN companies c ON c.owner_id = p.id
       WHERE p.id = $1`,
      [id]
    );

    if (result.rows.length === 0) return reply.code(404).send({ error: "Player not found" });

    const row = result.rows[0];
    return {
      id: row.id,
      username: row.username,
      email: row.email,
      displayName: row.display_name,
      personalBalance: row.personal_balance,
      currentAirportIcao: row.current_airport_icao,
      createdAt: row.created_at,
      company: row.company_id ? {
        id: row.company_id,
        name: row.company_name,
        balance: row.company_balance,
        reputation: row.company_reputation,
        simVersion: row.company_sim_version,
      } : null,
    };
  });
}
