"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;

    const result = await signIn("credentials", { email, password, redirect: false });

    setLoading(false);
    if (result?.error) {
      setError("Invalid email or password. Please try again.");
    } else {
      router.push("/dashboard");
      router.refresh();
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "1.5rem", background: "radial-gradient(ellipse at 60% 0%, rgba(108,99,255,0.12) 0%, transparent 60%)" }}>
      <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "2.5rem", textDecoration: "none" }}>
        <span style={{ fontWeight: 800, fontSize: "1.4rem", background: "linear-gradient(135deg,#6c63ff,#a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          ⚡ LeadPilot
        </span>
      </Link>

      <div className="glass animate-in" style={{ width: "100%", maxWidth: "420px", padding: "2.5rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 800, marginBottom: "0.5rem" }}>Welcome back</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: "2rem" }}>Sign in to your team account</p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <div>
            <label htmlFor="email" style={{ fontSize: "0.8rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.4rem" }}>Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="you@company.com" />
          </div>
          <div>
            <label htmlFor="password" style={{ fontSize: "0.8rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.4rem" }}>Password</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" className="input" placeholder="••••••••" />
          </div>

          {error && (
            <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171", padding: "0.75rem", borderRadius: "8px", fontSize: "0.85rem" }}>
              {error}
            </div>
          )}

          <button id="login-submit" type="submit" className="btn-primary" disabled={loading} style={{ justifyContent: "center", padding: "0.85rem", marginTop: "0.5rem", fontSize: "1rem" }}>
            {loading ? "Signing in…" : "Sign In →"}
          </button>
        </form>

        <div style={{ marginTop: "2rem", padding: "1rem", background: "rgba(108,99,255,0.06)", borderRadius: "10px", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          <strong style={{ color: "var(--text-primary)", display: "block", marginBottom: "0.5rem" }}>Demo Credentials</strong>
          <div>Admin: <code style={{ color: "#a78bfa" }}>admin@leadplatform.com</code> / <code style={{ color: "#a78bfa" }}>admin123</code></div>
          <div>Member: <code style={{ color: "#a78bfa" }}>member@leadplatform.com</code> / <code style={{ color: "#a78bfa" }}>member123</code></div>
        </div>
      </div>

      <footer style={{ marginTop: "2rem", color: "var(--text-secondary)", fontSize: "0.75rem" }}>
        Built for{" "}
        <a href="https://digitalheroesco.com" target="_blank" rel="noopener noreferrer" style={{ color: "#a78bfa" }}>
          Digital Heroes Training Task
        </a>
      </footer>
    </div>
  );
}
