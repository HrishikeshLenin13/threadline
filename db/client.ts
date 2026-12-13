import { drizzle } from "drizzle-orm/neon-http";
export function database() {
  if (!process.env.DATABASE_URL) throw Error("Missing database configuration");
  return drizzle(process.env.DATABASE_URL);
}
