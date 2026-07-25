import type { NextAuthConfig } from "next-auth";

// Edge-safe auth config — no DB imports, just JWT verification
// Used by middleware which runs on the Edge runtime
export const authConfig: NextAuthConfig = {
  providers: [],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isProtected =
        nextUrl.pathname.startsWith("/dashboard") ||
        nextUrl.pathname.startsWith("/leads") ||
        nextUrl.pathname.startsWith("/admin");
      const isAdminRoute = nextUrl.pathname.startsWith("/admin");

      if (isProtected && !isLoggedIn) {
        return Response.redirect(new URL("/login", nextUrl));
      }
      if (isAdminRoute && (auth?.user as { role?: string })?.role !== "ADMIN") {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: string }).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
  trustHost: true,
  secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || "knqKl1rlSteIT+8hgaMWB6bOfxEZE+APYLwT4IkLNk8=",
  session: { strategy: "jwt" },
};
