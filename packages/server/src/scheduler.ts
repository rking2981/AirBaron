import { db } from "./db";
import { replenishAirport } from "./routes/jobs";

const INTERVAL_MS = 5 * 60 * 1000; // check every 5 minutes

export function startScheduler() {
  setInterval(replenishAll, INTERVAL_MS);
  // Also run once at startup so the DB isn't empty on first boot
  replenishAll();
}

async function replenishAll() {
  try {
    // Find all airports that have at least one job (i.e. are "active")
    // and whose live pool has dropped below the threshold
    const result = await db.query(`
      SELECT j.origin_icao, COUNT(*) FILTER (
        WHERE j.status = 'available' AND j.expires_at > NOW()
      ) AS live_count
      FROM jobs j
      GROUP BY j.origin_icao
      HAVING COUNT(*) FILTER (WHERE j.status = 'available' AND j.expires_at > NOW()) < $1
    `, [20]);

    if (result.rows.length === 0) return;

    for (const row of result.rows) {
      await replenishAirport(row.origin_icao, parseInt(row.live_count));
    }
  } catch (err) {
    console.error("[scheduler] replenishAll error:", err);
  }
}
