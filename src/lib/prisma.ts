import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// Supabase uses port 6543 for connection pooling (PgBouncer)
// Always ensure we use the pooler port
const rawUrl = process.env.DATABASE_URL ?? "";
const connectionString = rawUrl.includes(":5432")
  ? rawUrl.replace(":5432", ":6543")
  : rawUrl;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set");
}

function makePrismaClient() {
  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: 5,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
  });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? makePrismaClient();

// Always cache in globalThis (even in production) to reuse pool across warm serverless lambdas
globalForPrisma.prisma = prisma;

