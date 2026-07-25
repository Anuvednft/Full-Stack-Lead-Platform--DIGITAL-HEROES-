import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg", "pg"],
  env: {
    DATABASE_URL: "postgresql://postgres:Ved72528180@db.dnauklagmkcarsklejsd.supabase.co:6543/postgres",
  },
};

export default nextConfig;
