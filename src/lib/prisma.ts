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
    max: 1,
  });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? makePrismaClient();

// Cache in dev to avoid too many connections from HMR
// In production (Vercel), each serverless invocation is isolated anyway
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

