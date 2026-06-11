import "dotenv/config";
import { Pool } from "pg";

const db = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });

async function verify() {
  const { rows } = await db.query(`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  `);
  console.log(rows.map((r: { tablename: string }) => r.tablename).join("\n"));
  await db.end();
}

verify();
