"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      identifier: identifier.trim(),
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Mobile number ya password galat hai. Dobara koshish karein.");
      setLoading(false);
      return;
    }

    const res = await fetch("/api/auth/session");
    const session = await res.json();
    router.refresh();
    if (session?.user?.role === "ADMIN") {
      router.push("/admin");
    } else {
      router.push("/agent");
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#070a10",
      padding: "1.5rem",
    }}>
      <div className="animate-fade-in" style={{ width: "100%", maxWidth: "430px" }}>
        {/* Logo & Brand */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <Link href="/" style={{ display: "inline-block", marginBottom: "0.9rem" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Direct Deal Real Estate"
              style={{ height: "90px", width: "auto", margin: "0 auto", objectFit: "contain" }}
            />
          </Link>
          <h1 style={{
            fontFamily: "var(--font-serif), Georgia, serif",
            fontSize: "1.85rem",
            fontWeight: 600,
            color: "#f8fafc",
            marginBottom: "0.3rem",
          }}>
            Direct Deal
          </h1>
          <p style={{ color: "#8899aa", fontSize: "0.82rem", letterSpacing: "0.06em", textTransform: "uppercase" }}>
            Real Estate Agents Portal
          </p>
        </div>

        {/* Login Card */}
        <div style={{
          background: "#0c121d",
          border: "1px solid rgba(255, 255, 255, 0.09)",
          borderTop: "2px solid #c9a962",
          borderRadius: "12px",
          padding: "2rem",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.45)",
        }}>
          <h2 style={{
            fontSize: "1rem",
            fontWeight: 600,
            color: "#f1f5f9",
            marginBottom: "1.5rem",
          }}>
            Sign In to Your Account
          </h2>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <label className="label" htmlFor="login-identifier">Mobile Number</label>
                <span style={{ fontSize: "0.7rem", color: "#64748b" }}>Admin: Email</span>
              </div>
              <input
                type="text"
                autoComplete="username"
                className="input-field"
                placeholder="0300-1234567"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                id="login-identifier"
              />
            </div>

            <div style={{ marginBottom: "1.5rem" }}>
              <label className="label" htmlFor="login-password">Password</label>
              <input
                type="password"
                className="input-field"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                id="login-password"
              />
            </div>

            {error && (
              <div style={{
                background: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.3)",
                borderRadius: "8px",
                padding: "0.75rem 1rem",
                color: "#ef4444",
                fontSize: "0.84rem",
                marginBottom: "1rem",
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              id="login-submit"
              style={{
                width: "100%",
                padding: "0.85rem",
                borderRadius: "6px",
                border: "none",
                background: "#c9a962",
                color: "#070a10",
                fontWeight: 700,
                fontSize: "0.9rem",
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.7 : 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
              }}
            >
              {loading ? (
                <>
                  <div className="spinner" style={{ width: "16px", height: "16px", borderTopColor: "#070a10" }} />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p style={{
            textAlign: "center",
            color: "#64748b",
            fontSize: "0.78rem",
            marginTop: "1.5rem",
          }}>
            Authorized agents only. Contact administration for access.
          </p>
          <div style={{ textAlign: "center", marginTop: "0.9rem" }}>
            <Link
              href="/"
              style={{
                color: "#c9a962",
                fontSize: "0.82rem",
                textDecoration: "none",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
              }}
            >
              <ArrowLeft size={14} />
              Back to Direct Deal Website
            </Link>
          </div>
        </div>

        <p style={{
          textAlign: "center",
          color: "#475569",
          fontSize: "0.75rem",
          marginTop: "1.5rem",
        }}>
          &copy; 2026 Direct Deal Real Estate. All rights reserved.
        </p>
      </div>
    </div>
  );
}
