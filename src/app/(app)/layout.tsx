import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import SessionProvider from "@/components/SessionProvider";

export const metadata: Metadata = {
  title: "Dashboard — LeadPilot",
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <SessionProvider session={session}>
      <div style={{ display: "flex", minHeight: "100vh" }}>
        <Sidebar role={session.user.role as string} userName={session.user.name ?? ""} />
        <main style={{ flex: 1, overflowY: "auto", padding: "2rem", maxHeight: "100vh" }}>
          {children}
        </main>
      </div>
    </SessionProvider>
  );
}
