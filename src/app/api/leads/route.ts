import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Prisma } from "@prisma/client";

const createLeadSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email required"),
  phone: z.string().optional(),
  company: z.string().optional(),
});

// POST /api/leads — Public: create a lead from the capture form
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = createLeadSchema.parse(body);

    const lead = await prisma.lead.create({
      data: {
        ...data,
        status: "NEW",
      },
    });

    return NextResponse.json(lead, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ errors: err.issues }, { status: 422 });
    }
    console.error("POST /api/leads error:", err);
    return NextResponse.json(
      { error: "Internal server error", details: String(err) },
      { status: 500 }
    );
  }
}

// GET /api/leads — Authenticated: list leads with pagination + filtering
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = req.nextUrl;
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20")));
  const status = searchParams.get("status") ?? undefined;
  const assigneeId = searchParams.get("assignee") ?? undefined;
  const search = searchParams.get("search") ?? undefined;

  const skip = (page - 1) * limit;

  const where: Prisma.LeadWhereInput = {
    ...(status && { status: status as Prisma.EnumLeadStatusFilter }),
    ...(assigneeId && { assignedToId: assigneeId }),
    // Members can only see their assigned leads
    ...(session.user.role === "MEMBER" && { assignedToId: session.user.id }),
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as Prisma.QueryMode } },
        { email: { contains: search, mode: "insensitive" as Prisma.QueryMode } },
        { company: { contains: search, mode: "insensitive" as Prisma.QueryMode } },
      ],
    }),
  };

  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      skip,
      take: limit,
      include: { assignedTo: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.lead.count({ where }),
  ]);

  return NextResponse.json({
    data: leads,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
}
