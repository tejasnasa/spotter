import { NextResponse } from "next/server";
import { Pool } from "pg";
import { getEnv } from "@/env";

export async function GET() {
  try {
    const env = getEnv();
    const pool = new Pool({
      connectionString: env.DATABASE_URL,
      max: 1,
      connectionTimeoutMillis: 5000,
    });
    try {
      await pool.query("select 1");
    } finally {
      await pool.end();
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
