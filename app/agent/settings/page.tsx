"use client";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

export default function AgentSettingsPage() {
  const { data: session } = useSession();
  const sessionUser = session?.user as { name?: string; phone?: string | null; email?: string | null } | undefined;

  const [profile, setProfile] = useState({ agencyName: "", website: "", email: "" });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showPasswords, setShowPasswords] = useState(false);

  const [pwLoading, setPwLoading] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/agent/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setProfile({
          agencyName: data.agencyName || "",
          website: data.website || "",
          email: data.email || "",
        });
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPwMsg({ type: "err", text: "New password aur Confirm password match nahi kar rahe" });
      return;
    }
    if (passwords.newPassword.length < 8) {
      setPwMsg({ type: "err", text: "Naya password kam az kam 8 characters ka hona chahiye" });
      return;
    }

    setPwLoading(true);
    try {
      const res = await fetch("/api/agent/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwMsg({ type: "err", text: data.error || "Password update fail ho gaya" });
      } else {
        setPwMsg({ type: "ok", text: "✅ Password successfully change ho gaya!" });
        setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      }
    } catch {
      setPwMsg({ type: "err", text: "Network error. Dobara koshish karein." });
    } finally {
      setPwLoading(false);
    }
  }

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setProfileLoading(true);
    try {
      const res = await fetch("/api/agent/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg({ type: "err", text: data.error || "Profile update fail ho gaya" });
      } else {
        setProfileMsg({ type: "ok", text: "✅ Profile details save ho gayin!" });
      }
    } catch {
      setProfileMsg({ type: "err", text: "Network error. Dobara koshish karein." });
    } finally {
      setProfileLoading(false);
    }
  }

  const msgBox = (msg: { type: "ok" | "err"; text: string } | null) => msg ? (
    <div style={{
      padding: "0.75rem",
      borderRadius: "8px",
      marginBottom: "1rem",
      background: msg.type === "ok" ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
      border: `1px solid ${msg.type === "ok" ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`,
      color: msg.type === "ok" ? "#22c55e" : "#ef4444",
      fontSize: "0.85rem",
    }}>{msg.text}</div>
  ) : null;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🔑 Account & Password</h1>
          <p className="page-subtitle">Apna password aur agency details update karein</p>
        </div>
      </div>

      <div className="page-content">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", alignItems: "start" }}>
          {/* Change Password */}
          <form onSubmit={handlePasswordSubmit}>
            <div className="form-section" style={{ margin: 0 }}>
              <div className="form-section-title" style={{ justifyContent: "space-between" }}>
                <span>🔐 Change Password</span>
                <button
                  type="button"
                  onClick={() => setShowPasswords((v) => !v)}
                  style={{
                    background: "transparent", border: "none", color: "#8899aa",
                    fontSize: "0.75rem", cursor: "pointer",
                  }}
                >
                  {showPasswords ? "🙈 Hide" : "👁️ Show"}
                </button>
              </div>

              <div style={{
                padding: "0.75rem", marginBottom: "1rem",
                background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)",
                borderRadius: "8px", fontSize: "0.82rem", color: "#8899aa",
              }}>
                <div><strong style={{ color: "#f0f4f8" }}>{sessionUser?.name || "Agent"}</strong></div>
                <div>Login Mobile: <strong style={{ color: "#818cf8" }}>{sessionUser?.phone || sessionUser?.email || "—"}</strong></div>
              </div>

              <div style={{ marginBottom: "0.75rem" }}>
                <label className="label">Current Password *</label>
                <input
                  type={showPasswords ? "text" : "password"}
                  className="input-field"
                  placeholder="Purana password dalein"
                  value={passwords.currentPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                  required
                />
              </div>

              <div style={{ marginBottom: "0.75rem" }}>
                <label className="label">New Password *</label>
                <input
                  type={showPasswords ? "text" : "password"}
                  className="input-field"
                  placeholder="Min 8 characters"
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                  required
                  minLength={8}
                />
              </div>

              <div style={{ marginBottom: "1.25rem" }}>
                <label className="label">Confirm New Password *</label>
                <input
                  type={showPasswords ? "text" : "password"}
                  className="input-field"
                  placeholder="Naya password dobara dalein"
                  value={passwords.confirmPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
                  required
                  minLength={8}
                />
              </div>

              {msgBox(pwMsg)}

              <button type="submit" className="btn-primary" disabled={pwLoading} style={{ width: "100%" }}>
                {pwLoading ? "⏳ Updating..." : "🔐 Update Password"}
              </button>
            </div>
          </form>

          {/* Optional Profile Details */}
          <form onSubmit={handleProfileSubmit}>
            <div className="form-section" style={{ margin: 0 }}>
              <div className="form-section-title">🏢 Agency Details (Optional)</div>

              <div style={{ marginBottom: "0.75rem" }}>
                <label className="label">Agency / Company Name</label>
                <input
                  className="input-field"
                  placeholder="Ali Properties"
                  value={profile.agencyName}
                  onChange={(e) => setProfile((p) => ({ ...p, agencyName: e.target.value }))}
                />
              </div>

              <div style={{ marginBottom: "0.75rem" }}>
                <label className="label">Email (Optional)</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="agent@email.com"
                  value={profile.email}
                  onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                />
              </div>

              <div style={{ marginBottom: "1.25rem" }}>
                <label className="label">Website (Optional)</label>
                <input
                  className="input-field"
                  placeholder="https://www.agency.pk"
                  value={profile.website}
                  onChange={(e) => setProfile((p) => ({ ...p, website: e.target.value }))}
                />
              </div>

              {msgBox(profileMsg)}

              <button type="submit" className="btn-secondary" disabled={profileLoading} style={{ width: "100%" }}>
                {profileLoading ? "⏳ Saving..." : "💾 Save Profile Details"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
