import { PrismaClient } from "@prisma/client";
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

function createPrismaClient() {
  const connectionString = getConnectionString();
  process.env.DATABASE_URL = connectionString;
  
  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: 1,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 1000,
  });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
