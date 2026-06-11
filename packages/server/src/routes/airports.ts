import type { FastifyInstance } from "fastify";
import { db } from "../db";

export async function airportsRoutes(fastify: FastifyInstance) {

  // GET /airports/search?q=EGLL — typeahead; all airports including shared custom locations
  fastify.get<{
    Querystring: { q: string };
  }>("/airports/search", async (request, reply) => {
    const q = (request.query.q ?? "").trim().toUpperCase();
    if (q.length < 2) return [];

    const result = await db.query(
      `SELECT icao, name, city, country, longest_runway_length_m, surface_type, is_custom
       FROM airports
       WHERE icao ILIKE $1 OR name ILIKE $2 OR city ILIKE $2
       ORDER BY
         CASE WHEN icao = $3 THEN 0 ELSE 1 END,
         longest_runway_length_m DESC
       LIMIT 10`,
      [`${q}%`, `%${q}%`, q]
    );
    return result.rows.map((r) => ({
      icao: r.icao,
      name: r.name,
      city: r.city,
      country: r.country,
      runwayLengthM: r.longest_runway_length_m,
      surfaceType: r.surface_type,
      isCustom: r.is_custom,
    }));
  });

  // POST /airports/custom — create a custom landing location
  fastify.post<{
    Body: {
      playerId: string;
      code: string;
      name: string;
      latitude: number;
      longitude: number;
      elevationFt: number;
      runwayLengthM: number;
      surfaceType: string;
    };
  }>("/airports/custom", async (request, reply) => {
    const { playerId, code, name, latitude, longitude, elevationFt, runwayLengthM, surfaceType } = request.body;

    if (!playerId?.trim())    return reply.code(400).send({ error: "playerId is required" });
    if (!code?.trim())        return reply.code(400).send({ error: "code is required" });
    if (!name?.trim())        return reply.code(400).send({ error: "name is required" });
    if (latitude == null || longitude == null) return reply.code(400).send({ error: "lat/lon required" });

    const SURFACES = ["paved", "grass", "gravel", "water", "helipad"];
    if (!SURFACES.includes(surfaceType)) {
      return reply.code(400).send({ error: "Invalid surface type" });
    }

    // Prefix with CX- to avoid collisions with real ICAO codes
    const icao = `CX-${code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5)}`;

    const conflict = await db.query("SELECT icao FROM airports WHERE icao = $1", [icao]);
    if (conflict.rows.length > 0) {
      return reply.code(409).send({ error: `Code ${icao} is already taken — choose a different code` });
    }

    const playerCheck = await db.query("SELECT id FROM players WHERE id = $1", [playerId]);
    if (playerCheck.rows.length === 0) return reply.code(404).send({ error: "Player not found" });

    const result = await db.query(
      `INSERT INTO airports
         (icao, name, city, country, latitude, longitude,
          elevation_ft, longest_runway_length_m, surface_type,
          is_custom, created_by_player_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,true,$10)
       RETURNING icao, name, city, latitude, longitude,
                 elevation_ft, longest_runway_length_m, surface_type`,
      [icao, name.trim(), "Custom", "Custom",
       latitude, longitude, elevationFt ?? 0,
       runwayLengthM ?? 0, surfaceType, playerId]
    );

    return reply.code(201).send(result.rows[0]);
  });

  // GET /airports/custom — list all shared custom locations; pass ?playerId= to mark which are yours
  fastify.get<{
    Querystring: { playerId?: string };
  }>("/airports/custom", async (request, reply) => {
    const { playerId } = request.query;
    const result = await db.query(
      `SELECT a.icao, a.name, a.latitude, a.longitude, a.elevation_ft,
              a.longest_runway_length_m, a.surface_type,
              a.created_by_player_id,
              p.username AS creator_name
       FROM airports a
       LEFT JOIN players p ON p.id = a.created_by_player_id
       WHERE a.is_custom = true
       ORDER BY a.name`,
      []
    );
    return result.rows.map((r) => ({
      icao: r.icao,
      name: r.name,
      latitude: r.latitude,
      longitude: r.longitude,
      elevationFt: r.elevation_ft,
      runwayLengthM: r.longest_runway_length_m,
      surfaceType: r.surface_type,
      createdByPlayerId: r.created_by_player_id,
      creatorName: r.creator_name ?? "Unknown",
      isOwner: r.created_by_player_id === playerId,
    }));
  });

  // DELETE /airports/custom/:icao — remove a custom location (only if not in use)
  fastify.delete<{
    Params: { icao: string };
    Querystring: { playerId: string };
  }>("/airports/custom/:icao", async (request, reply) => {
    const { icao } = request.params;
    const { playerId } = request.query;

    const airport = await db.query(
      "SELECT icao, created_by_player_id FROM airports WHERE icao = $1 AND is_custom = true",
      [icao]
    );
    if (airport.rows.length === 0) return reply.code(404).send({ error: "Custom location not found" });
    if (airport.rows[0].created_by_player_id !== playerId) {
      return reply.code(403).send({ error: "Not your custom location" });
    }

    // Block deletion if aircraft or bases reference it
    const inUse = await db.query(
      `SELECT 1 FROM aircraft WHERE current_airport_icao = $1
       UNION ALL
       SELECT 1 FROM bases WHERE airport_icao = $1 LIMIT 1`,
      [icao]
    );
    if (inUse.rows.length > 0) {
      return reply.code(409).send({ error: "Location is in use by aircraft or a base" });
    }

    await db.query("DELETE FROM airports WHERE icao = $1", [icao]);
    return reply.code(204).send();
  });
}
