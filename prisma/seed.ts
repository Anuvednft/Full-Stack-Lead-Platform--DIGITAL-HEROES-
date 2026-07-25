import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import * as dotenv from "dotenv";

dotenv.config();

const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://postgres:Ved72528180@db.dnauklagmkcarsklejsd.supabase.co:6543/postgres";
const pool = new Pool({ connectionString, ssl: { rejectUnauthorized: false } });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });


async function main() {
  console.log("🌱 Seeding database...");

  // Create admin user
  const adminPassword = await bcrypt.hash("admin123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@leadplatform.com" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@leadplatform.com",
      password: adminPassword,
      role: "ADMIN",
    },
  });

  // Create member user
  const memberPassword = await bcrypt.hash("member123", 12);
  const member = await prisma.user.upsert({
    where: { email: "member@leadplatform.com" },
    update: {},
    create: {
      name: "Sales Member",
      email: "member@leadplatform.com",
      password: memberPassword,
      role: "MEMBER",
    },
  });

  // Create sample leads
  const leads = [
    { name: "Alice Johnson", email: "alice@acme.com", phone: "+1-555-0101", company: "Acme Corp", status: "NEW" as const },
    { name: "Bob Smith", email: "bob@techstart.io", phone: "+1-555-0102", company: "TechStart", status: "CONTACTED" as const, assignedToId: member.id },
    { name: "Carol White", email: "carol@globalco.com", phone: "+1-555-0103", company: "GlobalCo", status: "QUALIFIED" as const, assignedToId: admin.id },
    { name: "David Brown", email: "david@innovate.co", phone: "+1-555-0104", company: "Innovate Co", status: "PROPOSAL" as const, assignedToId: member.id },
    { name: "Eva Martinez", email: "eva@digitalhub.net", phone: "+1-555-0105", company: "Digital Hub", status: "WON" as const, assignedToId: admin.id },
    { name: "Frank Lee", email: "frank@oldschool.biz", phone: "+1-555-0106", company: "Old School Biz", status: "LOST" as const },
  ];

  for (const leadData of leads) {
    const lead = await prisma.lead.create({ data: leadData });
    // Create initial activity
    await prisma.activity.create({
      data: {
        type: "CREATED",
        leadId: lead.id,
        actorId: admin.id,
        meta: { source: "seed" },
      },
    });
  }

  console.log("✅ Seeded:");
  console.log(`   Admin: admin@leadplatform.com / admin123`);
  console.log(`   Member: member@leadplatform.com / member123`);
  console.log(`   ${leads.length} leads created`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
