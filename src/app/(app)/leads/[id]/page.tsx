"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON", "LOST"];

interface Lead {
  id: string; name: string; email: string; phone?: string; company?: string;
  status: string; assignedToId?: string;
  assignedTo?: { id: string; name: string; email: string } | null;
  createdAt: string; updatedAt: string;
}

interface Note {
  id: string; content: string; createdAt: string;
  author: { id: string; name: string };
}

interface Activity {
  id: string; type: string; createdAt: string; meta?: Record<string, unknown>;
  actor: { id: string; name: string };
}

interface User {
  id: string; name: string; email: string; role: string;
}

function activityLabel(a: Activity) {
  switch (a.type) {
    case "CREATED": return `${a.actor.name} created this lead`;
    case "STATUS_CHANGED": return `${a.actor.name} changed status from ${(a.meta as { from: string })?.from} → ${(a.meta as { to: string })?.to}`;
    case "ASSIGNED": return `${a.actor.name} reassigned the lead`;
    case "NOTE_ADDED": return `${a.actor.name} added a note`;
    default: return a.type;
  }
}

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [id, setId] = useState("");
  const [lead, setLead] = useState<Lead | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [noteText, setNoteText] = useState("");
  const [noteLoading, setNoteLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [tab, setTab] = useState<"notes" | "activity">("notes");

  const isAdmin = (session?.user as { role?: string })?.role === "ADMIN";

  useEffect(() => {
    params.then(({ id: leadId }) => setId(leadId));
  }, [params]);

  const fetchAll = useCallback(async () => {
    if (!id) return;
    const [leadRes, notesRes, actRes] = await Promise.all([
      fetch(`/api/leads/${id}`),
      fetch(`/api/leads/${id}/notes`),
      fetch(`/api/leads/${id}/activity`),
    ]);
    if (!leadRes.ok) { router.push("/leads"); return; }
    setLead(await leadRes.json());
    setNotes(await notesRes.json());
    setActivity(await actRes.json());
  }, [id, router]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    if (isAdmin) fetch("/api/users").then((r) => r.json()).then(setUsers);
  }, [isAdmin]);

  async function updateLead(patch: Partial<Lead>) {
    setUpdating(true);
    await fetch(`/api/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    await fetchAll();
    setUpdating(false);
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    setNoteLoading(true);
    await fetch(`/api/leads/${id}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: noteText }),
    });
    setNoteText("");
    await fetchAll();
    setNoteLoading(false);
  }

  if (!lead) return <div style={{ padding: "3rem", color: "var(--text-secondary)" }}>Loading lead…</div>;

  return (
    <div className="animate-in">
      {/* Header */}
      <div style={{ marginBottom: "1.75rem" }}>
        <Link href="/leads" style={{ color: "var(--text-secondary)", textDecoration: "none", fontSize: "0.85rem" }}>← Back to Leads</Link>
        <h1 style={{ fontSize: "1.75rem", fontWeight: 800, marginTop: "0.5rem" }}>{lead.name}</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>{lead.email}{lead.company && ` · ${lead.company}`}</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: "1.5rem" }}>
        {/* Main */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Pipeline */}
          <div className="glass" style={{ padding: "1.5rem" }}>
            <h2 style={{ fontSize: "0.9rem", fontWeight: 700, marginBottom: "1rem", color: "var(--text-secondary)" }}>PIPELINE STATUS</h2>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {STATUSES.map((s) => (
                <button
                  key={s}
                  id={`status-${s}`}
                  disabled={updating || lead.status === s}
                  onClick={() => updateLead({ status: s })}
                  className={`badge badge-${s}`}
                  style={{
                    cursor: lead.status === s ? "default" : "pointer",
                    opacity: lead.status === s ? 1 : 0.4,
                    transform: lead.status === s ? "scale(1.05)" : "scale(1)",
                    transition: "all 0.2s",
                    border: lead.status === s ? undefined : "1px dashed rgba(255,255,255,0.1)",
                    padding: "0.4rem 1rem", fontSize: "0.8rem",
                  }}
                >
                  {lead.status === s && "✓ "}{s}
                </button>
              ))}
            </div>
          </div>

          {/* Notes + Activity tabs */}
          <div className="glass" style={{ padding: "1.5rem" }}>
            <div style={{ display: "flex", gap: "1rem", borderBottom: "1px solid var(--border)", marginBottom: "1.25rem" }}>
              {(["notes", "activity"] as const).map((t) => (
                <button
                  key={t}
                  id={`tab-${t}`}
                  onClick={() => setTab(t)}
                  style={{ padding: "0.5rem 0", background: "none", border: "none", color: tab === t ? "#a78bfa" : "var(--text-secondary)", fontWeight: tab === t ? 700 : 400, fontSize: "0.875rem", cursor: "pointer", borderBottom: tab === t ? "2px solid #6c63ff" : "2px solid transparent", marginBottom: "-1px", textTransform: "capitalize" }}
                >
                  {t === "notes" ? `📝 Notes (${notes.length})` : `⚡ Activity (${activity.length})`}
                </button>
              ))}
            </div>

            {tab === "notes" ? (
              <>
                <form onSubmit={addNote} style={{ display: "flex", gap: "0.75rem", marginBottom: "1.25rem" }}>
                  <textarea
                    id="note-input"
                    className="input"
                    rows={2}
                    placeholder="Add a note…"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    style={{ resize: "vertical" }}
                  />
                  <button type="submit" className="btn-primary" disabled={noteLoading || !noteText.trim()} style={{ whiteSpace: "nowrap" }}>
                    Add Note
                  </button>
                </form>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {notes.length === 0 ? <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>No notes yet.</p> : notes.map((n) => (
                    <div key={n.id} style={{ padding: "1rem", background: "var(--bg-surface)", borderRadius: "10px" }}>
                      <p style={{ fontSize: "0.875rem", lineHeight: 1.6 }}>{n.content}</p>
                      <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "0.5rem" }}>
                        {n.author.name} · {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {activity.length === 0 ? <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>No activity yet.</p> : activity.map((a) => (
                  <div key={a.id} style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#6c63ff", marginTop: "0.4rem", flexShrink: 0 }} />
                    <div>
                      <p style={{ fontSize: "0.875rem" }}>{activityLabel(a)}</p>
                      <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{new Date(a.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* Details */}
          <div className="glass" style={{ padding: "1.5rem" }}>
            <h3 style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "1rem" }}>LEAD DETAILS</h3>
            {[
              ["Email", lead.email],
              ["Phone", lead.phone ?? "—"],
              ["Company", lead.company ?? "—"],
              ["Created", new Date(lead.createdAt).toLocaleDateString()],
              ["Updated", new Date(lead.updatedAt).toLocaleDateString()],
            ].map(([label, value]) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", padding: "0.5rem 0", borderBottom: "1px solid var(--border)" }}>
                <span style={{ color: "var(--text-secondary)" }}>{label}</span>
                <span style={{ fontWeight: 500, textAlign: "right", maxWidth: "180px", wordBreak: "break-all" }}>{value}</span>
              </div>
            ))}
          </div>

          {/* Assignment — admin only */}
          {isAdmin && (
            <div className="glass" style={{ padding: "1.5rem" }}>
              <h3 style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "1rem" }}>ASSIGNMENT</h3>
              <select
                id="assign-select"
                className="select"
                value={lead.assignedToId ?? ""}
                onChange={(e) => updateLead({ assignedToId: e.target.value || undefined })}
                disabled={updating}
              >
                <option value="">Unassigned</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
              </select>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
