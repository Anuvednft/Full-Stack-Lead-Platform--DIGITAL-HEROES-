import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Use edge-safe auth config — no DB/Prisma imports allowed in middleware
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/dashboard/:path*", "/leads/:path*", "/admin/:path*"],
};

