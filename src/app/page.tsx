"use client";

import Link from "next/link";
import { useState } from "react";

export default function HomePage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const form = e.currentTarget;
    const data = {
      name: (form.elements.namedItem("name") as HTMLInputElement).value,
      email: (form.elements.namedItem("email") as HTMLInputElement).value,
      phone: (form.elements.namedItem("phone") as HTMLInputElement).value,
      company: (form.elements.namedItem("company") as HTMLInputElement).value,
    };

    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    setLoading(false);
    if (res.ok) {
      setSubmitted(true);
    } else {
      const body = await res.json();
      setError(body.error || "Something went wrong. Please try again.");
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Navbar */}
      <nav className="navbar" style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "1rem 2rem", borderBottom: "1px solid rgba(255,255,255,0.06)",
        backdropFilter: "blur(20px)", position: "sticky", top: 0, zIndex: 50,
      }}>
        <span style={{ fontWeight: 800, fontSize: "1.25rem", background: "linear-gradient(135deg,#6c63ff,#a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          ⚡ LeadPilot
        </span>
        <Link href="/login">
          <button className="btn-ghost">Team Login →</button>
        </Link>
      </nav>

      {/* Hero */}
      <main className="hero-main" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "4rem 1.5rem" }}>
        <div className="hero-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4rem", maxWidth: "1100px", width: "100%", alignItems: "center" }}>
          
          {/* Left: copy */}
          <div className="animate-in">
            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", background: "rgba(108,99,255,0.1)", border: "1px solid rgba(108,99,255,0.3)", borderRadius: "999px", padding: "0.3rem 0.9rem", marginBottom: "1.5rem", fontSize: "0.8rem", color: "#a78bfa" }}>
              🚀 Sales CRM Platform
            </div>
            <h1 style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)", fontWeight: 800, lineHeight: 1.1, marginBottom: "1.25rem" }}>
              Turn Leads Into{" "}
              <span style={{ background: "linear-gradient(135deg,#6c63ff,#a78bfa,#06b6d4)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                Closed Deals
              </span>
            </h1>
            <p style={{ fontSize: "1.05rem", color: "var(--text-secondary)", lineHeight: 1.7, marginBottom: "2rem" }}>
              A modern lead management platform for high-performing sales teams. Track every conversation, manage your pipeline, and never let a deal slip through the cracks.
            </p>
            <div className="hero-features" style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
              {[["🔥", "Real-time pipeline"], ["🔐", "Role-based access"], ["📊", "Activity tracking"]].map(([icon, text]) => (
                <div key={text} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                  <span>{icon}</span> {text}
                </div>
              ))}
            </div>
          </div>

          {/* Right: form */}
          <div className="glass animate-in" style={{ padding: "2rem", animationDelay: "0.1s" }}>
            {!submitted ? (
              <>
                <h2 style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.5rem" }}>Get in Touch</h2>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", marginBottom: "1.5rem" }}>Fill in your details and a team member will reach out.</p>
                
                <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  <div>
                    <label style={{ fontSize: "0.8rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.4rem" }}>Full Name *</label>
                    <input id="name" name="name" required className="input" placeholder="Alice Johnson" />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.8rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.4rem" }}>Email *</label>
                    <input id="email" name="email" type="email" required className="input" placeholder="alice@company.com" />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                    <div>
                      <label style={{ fontSize: "0.8rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.4rem" }}>Phone</label>
                      <input id="phone" name="phone" className="input" placeholder="+1 555 0101" />
                    </div>
                    <div>
                      <label style={{ fontSize: "0.8rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.4rem" }}>Company</label>
                      <input id="company" name="company" className="input" placeholder="Acme Corp" />
                    </div>
                  </div>

                  {error && (
                    <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171", padding: "0.75rem", borderRadius: "8px", fontSize: "0.85rem" }}>
                      {error}
                    </div>
                  )}

                  <button id="submit-lead" type="submit" className="btn-primary" disabled={loading} style={{ marginTop: "0.5rem", justifyContent: "center", padding: "0.8rem" }}>
                    {loading ? "Submitting…" : "Submit Enquiry →"}
                  </button>
                </form>
              </>
            ) : (
              <div style={{ textAlign: "center", padding: "1.5rem 0" }}>
                <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🎉</div>
                <h2 style={{ fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.75rem" }}>You&apos;re on our radar!</h2>
                <p style={{ color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  Thanks for reaching out. A member of our team will be in touch with you shortly.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer style={{ textAlign: "center", padding: "1.5rem", borderTop: "1px solid rgba(255,255,255,0.06)", color: "var(--text-secondary)", fontSize: "0.8rem" }}>
        Built for{" "}
        <a href="https://digitalheroesco.com" target="_blank" rel="noopener noreferrer" style={{ color: "#a78bfa", textDecoration: "none", fontWeight: 600 }}>
          Digital Heroes Training Task
        </a>
        {" "}· LeadPilot © 2025
      </footer>
    </div>
  );
}
