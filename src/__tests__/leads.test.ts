/**
 * Lead Flow Tests
 *
 * Tests for the core lead lifecycle flows:
 * 1. Creating a lead via the public form
 * 2. Updating lead status
 * 3. Adding notes to a lead
 */

jest.mock("@/lib/auth", () => ({ auth: jest.fn() }));
jest.mock("@/lib/prisma", () => ({
  prisma: {
    lead: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    note: { create: jest.fn(), findMany: jest.fn() },
    activity: { create: jest.fn(), findMany: jest.fn() },
    $transaction: jest.fn(),
  },
}));

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const mockAuth = auth as jest.MockedFunction<typeof auth>;
const mockPrisma = prisma as jest.Mocked<typeof prisma>;

function mockRequest(body?: object, method = "POST") {
  return {
    method,
    nextUrl: { searchParams: new URLSearchParams(), pathname: "/api/leads" },
    json: async () => body ?? {},
    url: "http://localhost:3000/api/leads",
  } as unknown as Request;
}

describe("Lead Flow: Public Form Submission", () => {
  it("should create a lead with status NEW from public form", async () => {
    const createdLead = {
      id: "lead-1", name: "Alice", email: "alice@test.com",
      phone: "+1-555-0101", company: "Acme", status: "NEW",
      createdAt: new Date(), updatedAt: new Date(),
    };
    (mockPrisma.lead as unknown as { create: jest.Mock }).create = jest.fn().mockResolvedValue(createdLead);

    const { POST } = await import("@/app/api/leads/route");
    const req = mockRequest({ name: "Alice", email: "alice@test.com", phone: "+1-555-0101", company: "Acme" });
    const res = await POST(req as unknown as Parameters<typeof POST>[0]);

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.status).toBe("NEW");
    expect(body.name).toBe("Alice");
  });

  it("should return 422 for invalid email in public form", async () => {
    const { POST } = await import("@/app/api/leads/route");
    const req = mockRequest({ name: "Bob", email: "not-an-email" });
    const res = await POST(req as unknown as Parameters<typeof POST>[0]);
    expect(res.status).toBe(422);
  });

  it("should return 422 if name is missing", async () => {
    const { POST } = await import("@/app/api/leads/route");
    const req = mockRequest({ email: "test@test.com" });
    const res = await POST(req as unknown as Parameters<typeof POST>[0]);
    expect(res.status).toBe(422);
  });
});

describe("Lead Flow: Status Update", () => {
  beforeEach(() => {
    mockAuth.mockResolvedValue({
      user: { id: "admin-1", name: "Admin", email: "a@test.com", role: "ADMIN" },
      expires: new Date(Date.now() + 86400000).toISOString(),
    });
  });

  it("should update lead status and create activity", async () => {
    const existingLead = {
      id: "lead-1", name: "Alice", email: "alice@test.com", status: "NEW",
      assignedToId: null, assignedTo: null, createdAt: new Date(), updatedAt: new Date(),
    };
    const updatedLead = { ...existingLead, status: "CONTACTED" };

    (mockPrisma.lead as unknown as { findUnique: jest.Mock }).findUnique = jest.fn().mockResolvedValue(existingLead);
    (mockPrisma.$transaction as unknown as jest.Mock) = jest.fn().mockResolvedValue([updatedLead]);

    const { PATCH } = await import("@/app/api/leads/[id]/route");
    const req = mockRequest({ status: "CONTACTED" }, "PATCH");
    const params = Promise.resolve({ id: "lead-1" });
    const res = await PATCH(req as unknown as Parameters<typeof PATCH>[0], { params });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("CONTACTED");
  });

  it("should return 404 if lead not found", async () => {
    (mockPrisma.lead as unknown as { findUnique: jest.Mock }).findUnique = jest.fn().mockResolvedValue(null);

    const { PATCH } = await import("@/app/api/leads/[id]/route");
    const req = mockRequest({ status: "CONTACTED" }, "PATCH");
    const params = Promise.resolve({ id: "nonexistent" });
    const res = await PATCH(req as unknown as Parameters<typeof PATCH>[0], { params });
    expect(res.status).toBe(404);
  });
});

describe("Lead Flow: Notes", () => {
  beforeEach(() => {
    mockAuth.mockResolvedValue({
      user: { id: "admin-1", name: "Admin", email: "a@test.com", role: "ADMIN" },
      expires: new Date(Date.now() + 86400000).toISOString(),
    });
    (mockPrisma.lead as unknown as { findUnique: jest.Mock }).findUnique = jest.fn().mockResolvedValue({
      id: "lead-1", assignedToId: "admin-1",
    });
  });

  it("should add a note and create activity in a transaction", async () => {
    const newNote = {
      id: "note-1", content: "Spoke with Alice today.", leadId: "lead-1",
      authorId: "admin-1", createdAt: new Date(),
      author: { id: "admin-1", name: "Admin" },
    };
    (mockPrisma.$transaction as unknown as jest.Mock) = jest.fn().mockResolvedValue([newNote, {}]);

    const { POST } = await import("@/app/api/leads/[id]/notes/route");
    const req = mockRequest({ content: "Spoke with Alice today." }, "POST");
    const params = Promise.resolve({ id: "lead-1" });
    const res = await POST(req as unknown as Parameters<typeof POST>[0], { params });

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.content).toBe("Spoke with Alice today.");
  });

  it("should return 422 for empty note content", async () => {
    const { POST } = await import("@/app/api/leads/[id]/notes/route");
    const req = mockRequest({ content: "" }, "POST");
    const params = Promise.resolve({ id: "lead-1" });
    const res = await POST(req as unknown as Parameters<typeof POST>[0], { params });
    expect(res.status).toBe(422);
  });
});
