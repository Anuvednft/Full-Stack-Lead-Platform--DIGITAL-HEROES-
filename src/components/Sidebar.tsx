"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface SidebarProps {
  role: string;
  userName: string;
}

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/leads", label: "Leads", icon: "👥" },
];

const adminItems = [
  { href: "/admin", label: "Admin", icon: "⚙️" },
];

export default function Sidebar({ role, userName }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const allNavItems = role === "ADMIN" ? [...navItems, ...adminItems] : navItems;

  return (
    <>
      {/* ── Desktop Sidebar ── */}
      <aside className="sidebar-desktop" style={{
        width: "240px", minWidth: "240px",
        background: "var(--bg-card)",
        borderRight: "1px solid var(--border)",
        flexDirection: "column",
        padding: "1.5rem 0",
        position: "sticky", top: 0, height: "100vh",
      }}>
        {/* Logo */}
        <div style={{ padding: "0 1.5rem", marginBottom: "2rem" }}>
          <span style={{ fontWeight: 800, fontSize: "1.2rem", background: "linear-gradient(135deg,#6c63ff,#a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            ⚡ LeadPilot
          </span>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: "0 0.75rem" }}>
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} style={{ textDecoration: "none" }}>
              <div style={{
                display: "flex", alignItems: "center", gap: "0.75rem",
                padding: "0.65rem 0.85rem", borderRadius: "10px",
                marginBottom: "0.25rem",
                background: isActive(item.href) ? "rgba(108,99,255,0.15)" : "transparent",
                color: isActive(item.href) ? "#a78bfa" : "var(--text-secondary)",
                fontWeight: isActive(item.href) ? 600 : 400,
                fontSize: "0.875rem",
                transition: "all 0.15s",
                cursor: "pointer",
                borderLeft: isActive(item.href) ? "3px solid #6c63ff" : "3px solid transparent",
              }}>
                <span>{item.icon}</span> {item.label}
              </div>
            </Link>
          ))}

          {role === "ADMIN" && (
            <>
              <div style={{ height: "1px", background: "var(--border)", margin: "1rem 0.5rem" }} />
              {adminItems.map((item) => (
                <Link key={item.href} href={item.href} style={{ textDecoration: "none" }}>
                  <div style={{
                    display: "flex", alignItems: "center", gap: "0.75rem",
                    padding: "0.65rem 0.85rem", borderRadius: "10px",
                    marginBottom: "0.25rem",
                    background: isActive(item.href) ? "rgba(108,99,255,0.15)" : "transparent",
                    color: isActive(item.href) ? "#a78bfa" : "var(--text-secondary)",
                    fontWeight: isActive(item.href) ? 600 : 400,
                    fontSize: "0.875rem",
                    transition: "all 0.15s",
                    cursor: "pointer",
                    borderLeft: isActive(item.href) ? "3px solid #6c63ff" : "3px solid transparent",
                  }}>
                    <span>{item.icon}</span> {item.label}
                  </div>
                </Link>
              ))}
            </>
          )}
        </nav>

        {/* User footer */}
        <div style={{ padding: "0 1.25rem", marginTop: "auto" }}>
          <div style={{ padding: "0.85rem", background: "var(--bg-surface)", borderRadius: "12px", marginBottom: "0.75rem" }}>
            <div style={{ fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.2rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{userName}</div>
            <div style={{ fontSize: "0.75rem" }}>
              <span style={{ background: role === "ADMIN" ? "rgba(108,99,255,0.2)" : "rgba(34,197,94,0.15)", color: role === "ADMIN" ? "#a78bfa" : "#4ade80", padding: "0.15rem 0.5rem", borderRadius: "999px", fontWeight: 600 }}>
                {role}
              </span>
            </div>
          </div>
          <button
            id="logout-btn"
            onClick={() => signOut({ callbackUrl: "/login" })}
            style={{ width: "100%", padding: "0.65rem", borderRadius: "10px", background: "transparent", border: "1px solid var(--border)", color: "var(--text-secondary)", fontSize: "0.8rem", cursor: "pointer", transition: "all 0.2s" }}
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── Mobile Bottom Nav ── */}
      <nav className="sidebar-mobile-nav">
        {allNavItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={isActive(item.href) ? "active" : ""}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          style={{
            display: "flex", flexDirection: "column", alignItems: "center",
            gap: "0.15rem", background: "none", border: "none",
            color: "var(--text-secondary)", fontSize: "0.65rem",
            fontWeight: 500, cursor: "pointer", padding: "0.35rem 1rem",
            minWidth: "60px",
          }}
        >
          <span style={{ fontSize: "1.35rem", lineHeight: 1 }}>🚪</span>
          <span>Logout</span>
        </button>
      </nav>
    </>
  );
}
