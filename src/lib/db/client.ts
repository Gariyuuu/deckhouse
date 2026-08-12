import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const sql = neon(process.env.DATABASE_URL!);

export const db = drizzle(sql, { schema });

/**
 * Wraps a *read* query so a Neon hiccup (quota, connection drop) degrades to
 * a safe empty value instead of throwing an uncaught error that crashes the
 * whole page/route with a 500. Logs server-side so the failure is still
 * visible. Never wrap a write (insert/update/delete) with this -- a failed
 * mutation must still surface to the caller.
 */
export async function safeQuery<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error("[db] query failed, returning fallback:", error);
    return fallback;
  }
}
