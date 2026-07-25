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
      if (connectionString.includes(":5432/")) {
        connectionString = connectionString.replace(":5432/", ":6543/");
      }
      return new PrismaPg(new Pool({ connectionString, ssl: { rejectUnauthorized: false } }));
    },
  },
});



