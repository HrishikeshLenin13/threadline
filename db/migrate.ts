import { migrate } from "drizzle-orm/neon-http/migrator";
import { database } from "./client";
await migrate(database(), { migrationsFolder: "drizzle" });
