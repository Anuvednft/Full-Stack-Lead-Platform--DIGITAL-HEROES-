/**
 * Auth Rules Tests
 *
 * These tests verify that the authentication and authorization rules
 * work correctly for the API routes.
 *
 * In a real environment these run against a test database.
 * Here we use jest mocks to isolate the logic.
 */

// Mock next-auth
jest.mock("@/lib/auth", () => ({
  auth: jest.fn(),
}));

// Mock prisma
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
    user: {
      findMany: jest.fn(),
    },
    activity: { create: jest.fn() },
    $transaction: jest.fn(),
  },
}));

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const mockAuth = auth as jest.MockedFunction<typeof auth>;
const mockPrisma = prisma as jest.Mocked<typeof prisma>;

// Helper: create a mock NextRequest
function mockRequest(body?: object, method = "GET", url = "http://localhost:3000/api/leads") {
  return {
    method,
    nextUrl: { searchParams: new URLSearchParams(), pathname: "/api/leads" },
    json: async () => body ?? {},
    url,
  } as unknown as Request;
}

describe("Auth Rule: Unauthenticated Access", () => {
  beforeEach(() => {
    mockAuth.mockResolvedValue(null);
  });

  it("should return 401 for GET /api/leads when not authenticated", async () => {
    const { GET } = await import("@/app/api/leads/route");
    const req = mockRequest(undefined, "GET");
    const res = await GET(req as unknown as Parameters<typeof GET>[0]);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("should return 401 for GET /api/users when not authenticated", async () => {
    const { GET } = await import("@/app/api/users/route");
    const req = mockRequest(undefined, "GET");
    const res = await GET(req as unknown as Parameters<typeof GET>[0]);
    expect(res.status).toBe(401);
  });
});

describe("Auth Rule: Role-based Access Control", () => {
  it("should return 403 for MEMBER accessing admin /api/users endpoint", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", name: "Member", email: "m@test.com", role: "MEMBER" },
      expires: new Date(Date.now() + 86400000).toISOString(),
    });

    const { GET } = await import("@/app/api/users/route");
    const req = mockRequest(undefined, "GET");
    const res = await GET(req as unknown as Parameters<typeof GET>[0]);
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toBe("Forbidden");
  });

  it("should allow ADMIN to access /api/users endpoint", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "admin-1", name: "Admin", email: "a@test.com", role: "ADMIN" },
      expires: new Date(Date.now() + 86400000).toISOString(),
    });
    (mockPrisma.user as unknown as { findMany: jest.Mock }).findMany.mockResolvedValue([]);

    const { GET } = await import("@/app/api/users/route");
    const req = mockRequest(undefined, "GET");
    const res = await GET(req as unknown as Parameters<typeof GET>[0]);
    expect(res.status).toBe(200);
  });

  it("should return 403 for MEMBER trying to delete a lead", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", name: "Member", email: "m@test.com", role: "MEMBER" },
      expires: new Date(Date.now() + 86400000).toISOString(),
    });

    const { DELETE } = await import("@/app/api/leads/[id]/route");
    const req = mockRequest(undefined, "DELETE");
    const params = Promise.resolve({ id: "lead-1" });
    const res = await DELETE(req as unknown as Parameters<typeof DELETE>[0], { params });
    expect(res.status).toBe(403);
  });
});

describe("Auth Rule: MEMBER Lead Scoping", () => {
  it("should scope leads to assigned-only for MEMBER role", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", name: "Member", email: "m@test.com", role: "MEMBER" },
      expires: new Date(Date.now() + 86400000).toISOString(),
    });

    const findManyMock = jest.fn().mockResolvedValue([]);
    const countMock = jest.fn().mockResolvedValue(0);
    (mockPrisma.lead as unknown as { findMany: jest.Mock }).findMany = findManyMock;
    (mockPrisma.lead as unknown as { count: jest.Mock }).count = countMock;

    const { GET } = await import("@/app/api/leads/route");
    const req = mockRequest(undefined, "GET");
    await GET(req as unknown as Parameters<typeof GET>[0]);

    // Verify that the query includes the member's user ID for scoping
    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ assignedToId: "user-1" }),
      })
    );
  });
});
