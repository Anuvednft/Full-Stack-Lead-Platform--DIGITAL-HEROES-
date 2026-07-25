import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Prisma } from "@prisma/client";

const STATUS_ORDER = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"];

export default async function DashboardPage() {
  const session = await auth();
  if (!session) return null;

  const isAdmin = session.user.role === "ADMIN";

  const where: Prisma.LeadWhereInput = isAdmin
    ? {}
    : { assignedToId: session.user.id };

  const [totalLeads, statusCounts, recentLeads] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.groupBy({ by: ["status"], where, _count: { id: true } }),
    prisma.lead.findMany({
      where,
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { assignedTo: { select: { name: true } } },
    }),
  ]);

  const statusMap = Object.fromEntries(statusCounts.map((s) => [s.status, s._count.id]));
  const wonCount = statusMap["WON"] ?? 0;
  const winRate = totalLeads > 0 ? Math.round((wonCount / totalLeads) * 100) : 0;

  const stats = [
    { label: "Total Leads", value: totalLeads, icon: "👥", color: "#6c63ff" },
    { label: "Won", value: wonCount, icon: "🏆", color: "#22c55e" },
    { label: "Win Rate", value: `${winRate}%`, icon: "📈", color: "#f59e0b" },
    { label: "In Progress", value: (statusMap["CONTACTED"] ?? 0) + (statusMap["QUALIFIED"] ?? 0) + (statusMap["PROPOSAL"] ?? 0), icon: "🔥", color: "#3b82f6" },
  ];

  return (
    <div className="animate-in">
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1.75rem", fontWeight: 800 }}>
          Welcome back, {session.user.name?.split(" ")[0]} 👋
        </h1>
        <p style={{ color: "var(--text-secondary)", marginTop: "0.25rem" }}>
          Here&apos;s what&apos;s happening with your {isAdmin ? "team&apos;s" : ""} leads.
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem", marginBottom: "2rem" }}>
        {stats.map((s) => (
          <div key={s.label} className="glass" style={{ padding: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.8rem", marginBottom: "0.5rem" }}>{s.label}</p>
                <p style={{ fontSize: "2rem", fontWeight: 800, color: s.color }}>{s.value}</p>
              </div>
              <span style={{ fontSize: "2rem" }}>{s.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Pipeline */}
      <div className="glass" style={{ padding: "1.5rem", marginBottom: "2rem" }}>
        <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "1.25rem" }}>Pipeline Overview</h2>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {STATUS_ORDER.map((status) => {
            const count = statusMap[status] ?? 0;
            const pct = totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0;
            return (
              <div key={status} style={{ flex: 1, textAlign: "center" }}>
                <div style={{ height: "60px", background: "var(--bg-surface)", borderRadius: "8px", overflow: "hidden", display: "flex", alignItems: "flex-end" }}>
                  <div style={{ width: "100%", height: `${pct}%`, minHeight: count > 0 ? "4px" : "0", background: "linear-gradient(to top, #6c63ff, #a78bfa)", transition: "height 0.6s ease" }} />
                </div>
                <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)", marginTop: "0.4rem" }}>{status}</div>
                <div style={{ fontSize: "0.9rem", fontWeight: 700 }}>{count}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Leads */}
      <div className="glass" style={{ padding: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
          <h2 style={{ fontSize: "1rem", fontWeight: 700 }}>Recent Leads</h2>
          <Link href="/leads" style={{ fontSize: "0.8rem", color: "#a78bfa", textDecoration: "none" }}>View all →</Link>
        </div>
        {recentLeads.length === 0 ? (
          <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>No leads yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {recentLeads.map((lead) => (
              <Link key={lead.id} href={`/leads/${lead.id}`} style={{ textDecoration: "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.85rem 1rem", background: "var(--bg-surface)", borderRadius: "10px", transition: "background 0.15s", cursor: "pointer" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{lead.name}</div>
                    <div style={{ color: "var(--text-secondary)", fontSize: "0.8rem" }}>{lead.email} {lead.company && `· ${lead.company}`}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    {lead.assignedTo && <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{lead.assignedTo.name}</span>}
                    <span className={`badge badge-${lead.status}`}>{lead.status}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
