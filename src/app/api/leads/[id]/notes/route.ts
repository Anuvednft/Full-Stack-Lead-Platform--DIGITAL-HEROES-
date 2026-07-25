import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

const noteSchema = z.object({
  content: z.string().min(1, "Note content is required"),
});

// GET /api/leads/[id]/notes
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Members can only view notes on their assigned leads
  if (session.user.role === "MEMBER" && lead.assignedToId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const notes = await prisma.note.findMany({
    where: { leadId: id },
    include: { author: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(notes);
}

// POST /api/leads/[id]/notes
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (session.user.role === "MEMBER" && lead.assignedToId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = noteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ errors: parsed.error.issues }, { status: 422 });

  const [note] = await prisma.$transaction([
    prisma.note.create({
      data: {
        content: parsed.data.content,
        leadId: id,
        authorId: session.user.id,
      },
      include: { author: { select: { id: true, name: true } } },
    }),
    prisma.activity.create({
      data: {
        type: "NOTE_ADDED",
        meta: { preview: parsed.data.content.substring(0, 80) },
        leadId: id,
        actorId: session.user.id,
      },
    }),
  ]);

  return NextResponse.json(note, { status: 201 });
}
