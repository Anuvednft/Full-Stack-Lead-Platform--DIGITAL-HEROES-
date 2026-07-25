import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

const updateLeadSchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"]).optional(),
  assignedToId: z.string().nullable().optional(),
  name: z.string().min(1).optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
});

async function getLead(id: string, userId: string, role: string) {
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: { assignedTo: { select: { id: true, name: true, email: true } } },
  });
  if (!lead) return null;
  // Members can only access their own assigned leads
  if (role === "MEMBER" && lead.assignedToId !== userId) return null;
  return lead;
}

// GET /api/leads/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const lead = await getLead(id, session.user.id, session.user.role as string);
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(lead);
}

// PATCH /api/leads/[id]
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const lead = await getLead(id, session.user.id, session.user.role as string);
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const parsed = updateLeadSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ errors: parsed.error.errors }, { status: 422 });

  const data = parsed.data;

  // Only admins can reassign leads
  if (data.assignedToId !== undefined && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden: only admins can assign leads" }, { status: 403 });
  }

  const activities = [];

  if (data.status && data.status !== lead.status) {
    activities.push({
      type: "STATUS_CHANGED" as const,
      meta: { from: lead.status, to: data.status },
      leadId: id,
      actorId: session.user.id,
    });
  }

  if (data.assignedToId !== undefined && data.assignedToId !== lead.assignedToId) {
    activities.push({
      type: "ASSIGNED" as const,
      meta: { assignedToId: data.assignedToId },
      leadId: id,
      actorId: session.user.id,
    });
  }

  const [updated] = await prisma.$transaction([
    prisma.lead.update({ where: { id }, data }),
    ...activities.map((a) => prisma.activity.create({ data: a })),
  ]);

  return NextResponse.json(updated);
}

// DELETE /api/leads/[id] — Admin only
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const exists = await prisma.lead.findUnique({ where: { id } });
  if (!exists) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.lead.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
