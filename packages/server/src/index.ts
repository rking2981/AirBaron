import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";
import { db } from "./db";
import { jobsRoutes } from "./routes/jobs";
import { playersRoutes } from "./routes/players";
import { companiesRoutes } from "./routes/companies";
import { aircraftRoutes } from "./routes/aircraft";
import { airportsRoutes } from "./routes/airports";
import { basesRoutes } from "./routes/bases";
import { startScheduler } from "./scheduler";

async function start() {
  const server = Fastify({ logger: true });

  await server.register(cors, { origin: true });
  await server.register(websocket);
  await server.register(jobsRoutes);
  await server.register(playersRoutes);
  await server.register(companiesRoutes);
  await server.register(aircraftRoutes);
  await server.register(airportsRoutes);
  await server.register(basesRoutes);

  server.get("/health", async () => {
    const result = await db.query("SELECT 1");
    return { status: "ok", db: result.rows.length > 0 ? "connected" : "error" };
  });

  const port = Number(process.env.PORT ?? 3001);

  try {
    await server.listen({ port, host: "0.0.0.0" });
    startScheduler();
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
}

start();
