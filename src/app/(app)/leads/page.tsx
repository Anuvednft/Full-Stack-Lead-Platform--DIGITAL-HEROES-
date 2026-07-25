"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

interface Lead {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  status: string;
  createdAt: string;
  assignedTo?: { id: string; name: string; email: string } | null;
}

interface Meta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const STATUSES = ["", "NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"];

export default function LeadsPage() {
  const { data: session } = useSession();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (status) params.set("status", status);
    if (search) params.set("search", search);
    const res = await fetch(`/api/leads?${params}`);
    const data = await res.json();
    setLeads(data.data);
    setMeta(data.meta);
    setLoading(false);
  }, [page, status, search]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this lead?")) return;
    await fetch(`/api/leads/${id}`, { method: "DELETE" });
    fetchLeads();
  }

  const isAdmin = (session?.user as { role?: string })?.role === "ADMIN";

  return (
    <div className="animate-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.75rem" }}>
        <div>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 800 }}>Leads</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", marginTop: "0.25rem" }}>
            {meta ? `${meta.total} total leads` : "Loading…"}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
        <form onSubmit={handleSearch} style={{ display: "flex", gap: "0.5rem", flex: 1 }}>
          <input
            id="leads-search"
            className="input"
            style={{ maxWidth: "320px" }}
            placeholder="Search by name, email, company…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="btn-primary">Search</button>
          {search && <button type="button" className="btn-ghost" onClick={() => { setSearch(""); setSearchInput(""); setPage(1); }}>Clear</button>}
        </form>
        <select id="status-filter" className="select" style={{ width: "160px" }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All Statuses</option>
          {STATUSES.slice(1).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="glass" style={{ overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "var(--text-secondary)" }}>Loading leads…</div>
        ) : leads.length === 0 ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "var(--text-secondary)" }}>No leads found.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Name", "Email", "Company", "Status", "Assigned To", "Created", ""].map((h) => (
                    <th key={h} style={{ padding: "0.85rem 1rem", textAlign: "left", fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 600, whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leads.map((lead, i) => (
                  <tr key={lead.id} style={{ borderBottom: "1px solid var(--border)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)", transition: "background 0.15s" }}>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <Link href={`/leads/${lead.id}`} style={{ fontWeight: 600, color: "var(--text-primary)", textDecoration: "none", fontSize: "0.875rem" }}>
                        {lead.name}
                      </Link>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>{lead.email}</td>
                    <td style={{ padding: "0.85rem 1rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>{lead.company ?? "—"}</td>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <span className={`badge badge-${lead.status}`}>{lead.status}</span>
                    </td>
                    <td style={{ padding: "0.85rem 1rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>{lead.assignedTo?.name ?? "—"}</td>
                    <td style={{ padding: "0.85rem 1rem", fontSize: "0.8rem", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: "0.85rem 1rem" }}>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <Link href={`/leads/${lead.id}`}>
                          <button className="btn-ghost" style={{ padding: "0.35rem 0.75rem", fontSize: "0.75rem" }}>View</button>
                        </Link>
                        {isAdmin && (
                          <button
                            id={`delete-lead-${lead.id}`}
                            onClick={() => handleDelete(lead.id)}
                            style={{ padding: "0.35rem 0.75rem", fontSize: "0.75rem", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171", borderRadius: "8px", cursor: "pointer" }}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {meta && meta.totalPages > 1 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem 1.5rem", borderTop: "1px solid var(--border)" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
              Page {meta.page} of {meta.totalPages} · {meta.total} leads
            </span>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={{ padding: "0.4rem 0.9rem", fontSize: "0.8rem" }}>← Prev</button>
              <button className="btn-ghost" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)} style={{ padding: "0.4rem 0.9rem", fontSize: "0.8rem" }}>Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
