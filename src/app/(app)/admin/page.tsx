import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function AdminPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") redirect("/dashboard");

  const [users, leadStats] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true, _count: { select: { assignedLeads: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.lead.groupBy({ by: ["status"], _count: { id: true } }),
  ]);

  const statusMap = Object.fromEntries(leadStats.map((s) => [s.status, s._count.id]));

  return (
    <div className="animate-in">
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1.75rem", fontWeight: 800 }}>⚙️ Admin Panel</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>Team management and platform overview.</p>
      </div>

      {/* Lead status summary */}
      <div className="glass" style={{ padding: "1.5rem", marginBottom: "2rem" }}>
        <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "1.25rem" }}>Lead Status Overview</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "0.75rem" }}>
          {["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"].map((s) => (
            <div key={s} style={{ textAlign: "center", padding: "1rem", background: "var(--bg-surface)", borderRadius: "12px" }}>
              <div style={{ fontSize: "1.5rem", fontWeight: 800 }}>{statusMap[s] ?? 0}</div>
              <span className={`badge badge-${s}`} style={{ marginTop: "0.4rem" }}>{s}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Team members */}
      <div className="glass" style={{ padding: "1.5rem" }}>
        <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "1.25rem" }}>Team Members</h2>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)" }}>
              {["Name", "Email", "Role", "Assigned Leads", "Joined"].map((h) => (
                <th key={h} style={{ padding: "0.85rem 1rem", textAlign: "left", fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} style={{ borderBottom: "1px solid var(--border)" }}>
                <td style={{ padding: "0.85rem 1rem", fontWeight: 600, fontSize: "0.875rem" }}>{user.name}</td>
                <td style={{ padding: "0.85rem 1rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>{user.email}</td>
                <td style={{ padding: "0.85rem 1rem" }}>
                  <span style={{ background: user.role === "ADMIN" ? "rgba(108,99,255,0.2)" : "rgba(34,197,94,0.15)", color: user.role === "ADMIN" ? "#a78bfa" : "#4ade80", padding: "0.2rem 0.6rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 600 }}>
                    {user.role}
                  </span>
                </td>
                <td style={{ padding: "0.85rem 1rem", fontSize: "0.875rem", fontWeight: 700, color: "#6c63ff" }}>{user._count.assignedLeads}</td>
                <td style={{ padding: "0.85rem 1rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>{new Date(user.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
