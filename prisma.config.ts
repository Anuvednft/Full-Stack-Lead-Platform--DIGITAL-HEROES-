import "dotenv/config";
import { defineConfig } from "prisma/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

function getConnectionString() {
  let url =
    process.env.DATABASE_URL ||
    "postgresql://postgres:Ved72528180@db.dnauklagmkcarsklejsd.supabase.co:6543/postgres";
  url = url.replace(":5432", "");
  if (!url.includes(":6543")) {
    url = url.replace(".supabase.co", ".supabase.co:6543");
  }
  return url;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: getConnectionString(),
  },
  migrate: {
    adapter: () => {
      return new PrismaPg(new Pool({ connectionString: getConnectionString(), ssl: { rejectUnauthorized: false } }));
    },
  },
});




