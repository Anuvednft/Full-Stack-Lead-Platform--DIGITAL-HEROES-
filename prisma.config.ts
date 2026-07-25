import "dotenv/config";
import { defineConfig } from "prisma/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrate: {
    adapter: () => {
      let connectionString =
        process.env.DATABASE_URL ||
        "postgresql://postgres:Ved72528180@db.dnauklagmkcarsklejsd.supabase.co:6543/postgres";
      connectionString = connectionString.replace(":5432", "");
      if (!connectionString.includes(":6543")) {
        connectionString = connectionString.replace(".supabase.co", ".supabase.co:6543");
      }
      return new PrismaPg(new Pool({ connectionString, ssl: { rejectUnauthorized: false } }));
    },
  },
});



