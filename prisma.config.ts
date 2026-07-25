import "dotenv/config";
import { defineConfig } from "prisma/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrate: {
    adapter: () => {
      const connectionString =
        process.env.DATABASE_URL ||
        "postgresql://postgres:Ved72528180@db.dnauklagmkcarsklejsd.supabase.co:5432/postgres";
      return new PrismaPg(new Pool({ connectionString, ssl: { rejectUnauthorized: false } }));
    },
  },
});



