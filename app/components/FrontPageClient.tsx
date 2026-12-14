"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ISLAMABAD_SECTORS, PROPERTY_TYPES, SECTOR_ZONES } from "@/lib/sectors-data";

interface SectorItem {
  id: string;
  name: string;
  zone: string;
}

const WHATSAPP_NUMBER = "923455300394";
const DISPLAY_PHONE = "+92-345-5300394";

const PURPOSES = [
  { value: "BUY", label: "Buy Property", sub: "Kharidna hai", icon: "🏡" },
  { value: "RENT", label: "Rent Property", sub: "Kiraye par chahiye", icon: "🔑" },
  { value: "SELL", label: "Sell My Property", sub: "Sale karni hai", icon: "💰" },
  { value: "RENT_OUT", label: "Rent Out", sub: "Kiraye par deni hai", icon: "🏢" },
  { value: "INVEST", label: "Investment", sub: "Advisory / Files", icon: "📈" },
];

const QUICK_FEATURES = [
  "Corner",
  "Park Facing",
  "Main Boulevard",
  "Brand New",
  "CDA Transfer",
  "Possession Ready",
  "Gated Community",
  "Near Markaz / Mosque",
];

const FEATURED_SECTORS = [
  "F-6", "F-7", "F-8", "F-10", "F-11",
  "E-7", "E-11", "G-11", "D-12", "B-17",
  "Blue Area", "DHA Phase 2", "Bahria Phase 7", "Gulberg Islamabad",
];

export default function FrontPageClient() {
  const [sectors, setSectors] = useState<SectorItem[]>(ISLAMABAD_SECTORS);
  const [form, setForm] = useState({
    purpose: "BUY",
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    zone: "",
    sector: "",
    customSector: "",
    blockStreet: "",
    propertyType: "HOUSE",
    areaSize: "",
    areaUnit: "MARLA",
    bedrooms: "",
    condition: "",
    price: "",
    priceUnit: "CRORE",
    timeline: "Immediate / Urgent",
    details: "",
  });
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [lastMessage, setLastMessage] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/sectors/public")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setSectors(data);
      })
      .catch(() => {});
  }, []);

  const zones = Array.from(new Set([...SECTOR_ZONES, ...sectors.map((s) => s.zone)]));
  const filteredSectors = form.zone
    ? sectors.filter((s) => s.zone === form.zone)
    : sectors;

  const isSeller = form.purpose === "SELL" || form.purpose === "RENT_OUT";

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "zone" && prev.sector && prev.sector !== "__custom__") {
        const valid = !value || sectors.some((s) => s.name === prev.sector && s.zone === value);
        if (!valid) next.sector = "";
      }
      return next;
    });
  }

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  function pickFeaturedSector(sectorName: string) {
    const match = sectors.find((s) => s.name === sectorName);
    setForm((prev) => ({
      ...prev,
      zone: match?.zone || "",
      sector: sectorName,
      customSector: "",
    }));
    const el = document.getElementById("requirement-form");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function buildWhatsAppMessage() {
    const purposeObj = PURPOSES.find((p) => p.value === form.purpose);
    const chosenSector =
      form.sector === "__custom__"
        ? form.customSector.trim() || "Other Islamabad"
        : form.sector || "Any Sector";
    const typeLabel =
      PROPERTY_TYPES.find((t) => t.value === form.propertyType)?.label || form.propertyType;

    const lines = [
      `*DIRECT DEAL REAL ESTATE — NEW INQUIRY*`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `*Purpose:* ${purposeObj?.label || form.purpose} (${purposeObj?.sub || ""})`,
      `*Client Name:* ${form.clientName.trim()}`,
      `*Client Phone:* ${form.clientPhone.trim()}`,
      form.clientEmail.trim() ? `*Email:* ${form.clientEmail.trim()}` : null,
      ``,
      `*Location (Islamabad):*`,
      `• Sector / Society: ${chosenSector}${form.zone ? ` (${form.zone})` : ""}`,
      form.blockStreet.trim() ? `• Block / Phase / Street: ${form.blockStreet.trim()}` : null,
      ``,
      `*Property Details:*`,
      `• Type: ${typeLabel}`,
      `• Size: ${form.areaSize} ${form.areaUnit}`,
      form.bedrooms ? `• Bedrooms: ${form.bedrooms}` : null,
      form.condition ? `• Condition / Furnish: ${form.condition}` : null,
      `• ${isSeller ? "Asking Demand" : "Budget"}: ${form.price} ${form.priceUnit}`,
      `• Timeline: ${form.timeline}`,
      selectedTags.length > 0 ? `• Preferences: ${selectedTags.join(", ")}` : null,
      form.details.trim() ? `\n*Additional Notes:*\n${form.details.trim()}` : null,
      ``,
      `_Sent via Direct Deal Real Estate Website_`,
    ].filter((l) => l !== null);

    return lines.join("\n");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = buildWhatsAppMessage();
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    setLastMessage(message);
    setSubmittedUrl(url);
    setCopied(false);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function copyMessage() {
    if (!lastMessage) return;
    try {
      await navigator.clipboard.writeText(lastMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // ignore clipboard restrictions
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(180deg, #070b14 0%, #0b1322 45%, #080d18 100%)",
      color: "#f0f4f8",
      position: "relative",
      overflowX: "hidden",
    }}>
      {/* Ambient luxury gold & navy glows */}
      <div style={{
        position: "fixed", top: "-180px", right: "-140px",
        width: "560px", height: "560px", borderRadius: "50%",
        background: "radial-gradient(circle, rgba(200,167,80,0.12) 0%, transparent 70%)",
        pointerEvents: "none", zIndex: 0,
      }} />
      <div style={{
        position: "fixed", bottom: "-200px", left: "-150px",
        width: "520px", height: "520px", borderRadius: "50%",
        background: "radial-gradient(circle, rgba(26,58,92,0.35) 0%, transparent 70%)",
        pointerEvents: "none", zIndex: 0,
      }} />

      {/* ─── TOP HEADER ───────────────────────────────────────────── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "rgba(8, 13, 24, 0.85)",
        backdropFilter: "blur(14px)",
        borderBottom: "1px solid rgba(200, 167, 80, 0.2)",
      }}>
        <div style={{
          maxWidth: "1200px", margin: "0 auto",
          padding: "0.75rem 1.25rem",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          gap: "1rem", flexWrap: "wrap",
        }}>
          {/* Brand Logo */}
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.75rem", textDecoration: "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Direct Deal Real Estate"
              style={{ height: "52px", width: "auto", objectFit: "contain" }}
            />
            <div>
              <div style={{ fontWeight: 800, fontSize: "1.02rem", color: "#f0f4f8", letterSpacing: "0.2px" }}>
                Direct Deal <span style={{ color: "#c8a750" }}>Real Estate</span>
              </div>
              <div style={{ fontSize: "0.72rem", color: "#8899aa", letterSpacing: "0.8px", textTransform: "uppercase" }}>
                Islamabad Property Hub
              </div>
            </div>
          </Link>

          {/* Right side navigation + Real Estate Agents Login */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.9rem", flexWrap: "wrap" }}>
            <a href="#requirement-form" style={{ color: "#cbd5e1", fontSize: "0.86rem", textDecoration: "none", fontWeight: 500 }}>
              Submit Requirement
            </a>
            <a href="#sectors" style={{ color: "#cbd5e1", fontSize: "0.86rem", textDecoration: "none", fontWeight: 500 }}>
              Sectors
            </a>
            <a href="#contact" style={{ color: "#cbd5e1", fontSize: "0.86rem", textDecoration: "none", fontWeight: 500 }}>
              Contact
            </a>
            <Link
              href="/login"
              className="btn-primary"
              style={{
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                padding: "0.58rem 1.15rem",
                fontSize: "0.84rem",
                boxShadow: "0 4px 18px rgba(200,167,80,0.28)",
              }}
            >
              🔐 Real Estate Agents Login
            </Link>
          </div>
        </div>
      </header>

      {/* ─── MAIN CONTENT ─────────────────────────────────────────── */}
      <main style={{ position: "relative", zIndex: 1, maxWidth: "1200px", margin: "0 auto", padding: "2rem 1.25rem 4rem" }}>

        {/* HERO */}
        <section className="landing-hero-grid">
          <div>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: "0.5rem",
              padding: "0.35rem 0.9rem", borderRadius: "999px",
              background: "rgba(200,167,80,0.12)",
              border: "1px solid rgba(200,167,80,0.3)",
              color: "#d4b96a", fontSize: "0.78rem", fontWeight: 700,
              letterSpacing: "0.6px", textTransform: "uppercase", marginBottom: "1.1rem",
            }}>
              ✦ Islamabad Luxury & Verified Real Estate
            </div>

            <h1 style={{
              fontSize: "clamp(1.9rem, 4vw, 3rem)",
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: "-0.6px",
              marginBottom: "1rem",
            }}>
              Buy, Sell or Rent in{" "}
              <span style={{
                background: "linear-gradient(135deg, #c8a750, #f3dc97)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}>
                Islamabad
              </span>{" "}
              with Direct Deal
            </h1>

            <p style={{ color: "#94a3b8", fontSize: "1rem", lineHeight: 1.7, marginBottom: "1.5rem", maxWidth: "580px" }}>
              F-Sectors, E-Sectors, G-Sectors, Blue Area, DHA, Bahria Town ya Gulberg — apni property requirement ya sale offer share karein. Hamari team turant WhatsApp par verified options aur direct deal arrange karegi.
            </p>

            <div style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap", alignItems: "center" }}>
              <a
                href="#requirement-form"
                className="btn-primary"
                style={{ textDecoration: "none", padding: "0.8rem 1.6rem", fontSize: "0.95rem" }}
              >
                ✦ Submit Requirement / Property
              </a>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  textDecoration: "none",
                  padding: "0.8rem 1.4rem",
                  borderRadius: "8px",
                  background: "rgba(37, 211, 102, 0.12)",
                  border: "1px solid rgba(37, 211, 102, 0.35)",
                  color: "#4ade80",
                  fontWeight: 700,
                  fontSize: "0.92rem",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.45rem",
                }}
              >
                📲 WhatsApp: {DISPLAY_PHONE}
              </a>
            </div>
          </div>

          {/* Luxury Brand Showcase Card */}
          <div style={{
            background: "linear-gradient(145deg, rgba(15, 25, 40, 0.92), rgba(10, 17, 30, 0.96))",
            border: "1px solid rgba(200, 167, 80, 0.28)",
            borderRadius: "20px",
            padding: "2rem",
            textAlign: "center",
            boxShadow: "0 24px 70px rgba(0, 0, 0, 0.45)",
          }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Direct Deal Real Estate — Buy / Sell / Invest"
              style={{ height: "170px", width: "auto", margin: "0 auto 1.25rem", objectFit: "contain" }}
            />
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "0.75rem",
              paddingTop: "1rem",
              borderTop: "1px solid rgba(255,255,255,0.08)",
            }}>
              {[
                { label: "Sectors Covered", value: `${sectors.length}+` },
                { label: "Direct Advisory", value: "100%" },
                { label: "WhatsApp Desk", value: "24/7" },
              ].map((stat) => (
                <div key={stat.label}>
                  <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "#c8a750" }}>{stat.value}</div>
                  <div style={{ fontSize: "0.72rem", color: "#8899aa" }}>{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── LUXURY REQUIREMENT & PROPERTY FORM ─────────────────── */}
        <section id="requirement-form" style={{ scrollMarginTop: "84px", marginBottom: "3.5rem" }}>
          <div style={{
            background: "linear-gradient(165deg, rgba(15, 25, 40, 0.96), rgba(10, 15, 26, 0.98))",
            border: "1px solid rgba(200, 167, 80, 0.3)",
            borderRadius: "20px",
            padding: "2rem",
            boxShadow: "0 25px 80px rgba(0, 0, 0, 0.5)",
          }}>
            <div style={{ textAlign: "center", marginBottom: "2rem" }}>
              <div style={{ color: "#c8a750", fontSize: "0.78rem", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "0.4rem" }}>
                DIRECT DEAL CONCIERGE DESK
              </div>
              <h2 style={{ fontSize: "clamp(1.4rem, 2.8vw, 2rem)", fontWeight: 800, marginBottom: "0.4rem" }}>
                Share Your Property Requirement or Listing
              </h2>
              <p style={{ color: "#8899aa", fontSize: "0.9rem" }}>
                Apni pasand ka sector, budget ya sale property ki details bharein — Submit par message seedha hamare WhatsApp par receive hoga.
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              {/* 1. Purpose selector */}
              <div style={{ marginBottom: "1.75rem" }}>
                <label className="label" style={{ marginBottom: "0.65rem" }}>1. Aap Kya Karna Chahte Hain? *</label>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  gap: "0.65rem",
                }}>
                  {PURPOSES.map((p) => {
                    const active = form.purpose === p.value;
                    return (
                      <button
                        type="button"
                        key={p.value}
                        onClick={() => setForm((prev) => ({ ...prev, purpose: p.value }))}
                        style={{
                          textAlign: "left",
                          padding: "0.85rem 1rem",
                          borderRadius: "12px",
                          border: `1px solid ${active ? "#c8a750" : "rgba(255,255,255,0.08)"}`,
                          background: active ? "rgba(200, 167, 80, 0.16)" : "rgba(255,255,255,0.03)",
                          cursor: "pointer",
                          transition: "all 0.2s",
                        }}
                      >
                        <div style={{ fontSize: "1.2rem", marginBottom: "0.25rem" }}>{p.icon}</div>
                        <div style={{ fontWeight: 700, fontSize: "0.88rem", color: active ? "#f3dc97" : "#f0f4f8" }}>
                          {p.label}
                        </div>
                        <div style={{ fontSize: "0.73rem", color: "#8899aa" }}>{p.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Client info + Location + Specs */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem", marginBottom: "1.25rem" }}>
                {/* Left Card: Client & Location */}
                <div style={{
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: "14px",
                  padding: "1.25rem",
                }}>
                  <div className="form-section-title">👤 Client & Islamabad Location</div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
                    <div>
                      <label className="label">Full Name *</label>
                      <input
                        name="clientName"
                        className="input-field"
                        placeholder="e.g. Tariq Mehmood"
                        value={form.clientName}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Your Mobile / WhatsApp *</label>
                      <input
                        name="clientPhone"
                        type="tel"
                        className="input-field"
                        placeholder="0300-1234567"
                        value={form.clientPhone}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: "0.75rem" }}>
                    <label className="label">Email (Optional)</label>
                    <input
                      name="clientEmail"
                      type="email"
                      className="input-field"
                      placeholder="name@email.com"
                      value={form.clientEmail}
                      onChange={handleChange}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
                    <div>
                      <label className="label">Islamabad Zone / Area</label>
                      <select name="zone" className="input-field" value={form.zone} onChange={handleChange}>
                        <option value="">All Islamabad</option>
                        {zones.map((z) => <option key={z} value={z}>{z}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">Sector / Society *</label>
                      <select
                        name="sector"
                        className="input-field"
                        value={form.sector}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Select Sector / Society</option>
                        {filteredSectors.map((s) => (
                          <option key={s.id} value={s.name}>{s.name}</option>
                        ))}
                        <option value="__custom__">+ Other Area / Custom</option>
                      </select>
                    </div>
                  </div>

                  {form.sector === "__custom__" && (
                    <div style={{ marginBottom: "0.75rem" }}>
                      <label className="label">Specify Sector / Society *</label>
                      <input
                        name="customSector"
                        className="input-field"
                        placeholder="e.g. TopCity-1, Mumtaz City, Park View City"
                        value={form.customSector}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  )}

                  <div>
                    <label className="label">
                      {isSeller ? "Block / Phase / Street / Plot No." : "Preferred Block / Phase (Optional)"}
                    </label>
                    <input
                      name="blockStreet"
                      className="input-field"
                      placeholder={isSeller ? "e.g. Street 14, Block B, House 22" : "e.g. Markaz, Street 1-20, Phase 2"}
                      value={form.blockStreet}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                {/* Right Card: Property Specifications */}
                <div style={{
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: "14px",
                  padding: "1.25rem",
                }}>
                  <div className="form-section-title">🏛️ Property Specifications</div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
                    <div>
                      <label className="label">Property Type *</label>
                      <select name="propertyType" className="input-field" value={form.propertyType} onChange={handleChange} required>
                        {PROPERTY_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Timeline</label>
                      <select name="timeline" className="input-field" value={form.timeline} onChange={handleChange}>
                        <option value="Immediate / Urgent">Immediate / Urgent</option>
                        <option value="Within 1 Month">Within 1 Month</option>
                        <option value="Within 3 Months">Within 3 Months</option>
                        <option value="Flexible / Investment">Flexible / Investment</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
                    <div>
                      <label className="label">Area Size *</label>
                      <input
                        name="areaSize"
                        type="number"
                        step="any"
                        min="1"
                        className="input-field"
                        placeholder="e.g. 10 or 1"
                        value={form.areaSize}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Area Unit *</label>
                      <select name="areaUnit" className="input-field" value={form.areaUnit} onChange={handleChange}>
                        <option value="MARLA">Marla</option>
                        <option value="KANAL">Kanal</option>
                        <option value="SQFT">Sq. Ft</option>
                        <option value="SQYD">Sq. Yd</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
                    <div>
                      <label className="label">{isSeller ? "Asking Demand *" : "Your Budget *"}</label>
                      <input
                        name="price"
                        type="number"
                        step="any"
                        min="1"
                        className="input-field"
                        placeholder={isSeller ? "e.g. 8.5" : "e.g. 5"}
                        value={form.price}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Price Unit *</label>
                      <select name="priceUnit" className="input-field" value={form.priceUnit} onChange={handleChange}>
                        <option value="CRORE">Crore (PKR)</option>
                        <option value="LAKH">Lakh (PKR)</option>
                        <option value="PKR">PKR (Exact)</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                    <div>
                      <label className="label">Bedrooms (Optional)</label>
                      <select name="bedrooms" className="input-field" value={form.bedrooms} onChange={handleChange}>
                        <option value="">Any / Not Applicable</option>
                        <option value="Studio">Studio</option>
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={`${n}+`}>{n}+ Bedrooms</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Condition / Furnish</label>
                      <select name="condition" className="input-field" value={form.condition} onChange={handleChange}>
                        <option value="">Any</option>
                        <option value="Brand New">Brand New</option>
                        <option value="Furnished">Furnished</option>
                        <option value="Semi Furnished">Semi Furnished</option>
                        <option value="Unfurnished">Unfurnished</option>
                        <option value="Grey Structure">Grey Structure</option>
                        <option value="Possession Plot">Possession Plot</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Preferences Chips + Description */}
              <div style={{
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: "14px",
                padding: "1.25rem",
                marginBottom: "1.5rem",
              }}>
                <label className="label" style={{ marginBottom: "0.6rem" }}>Key Features / Preferences (Optional)</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: "1rem" }}>
                  {QUICK_FEATURES.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        style={{
                          padding: "0.35rem 0.8rem",
                          borderRadius: "999px",
                          border: `1px solid ${active ? "#c8a750" : "rgba(255,255,255,0.1)"}`,
                          background: active ? "rgba(200,167,80,0.18)" : "rgba(255,255,255,0.03)",
                          color: active ? "#f3dc97" : "#94a3b8",
                          fontSize: "0.78rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "all 0.15s",
                        }}
                      >
                        {active ? "✓ " : ""}{tag}
                      </button>
                    );
                  })}
                </div>

                <label className="label">
                  {isSeller ? "Complete Property Details (Location, Demand, Features)" : "Additional Requirement Notes"}
                </label>
                <textarea
                  name="details"
                  rows={3}
                  className="input-field"
                  placeholder={
                    isSeller
                      ? "Apni sale/rent property ki complete details likhein — plot/house number, frontage, rental income, ya urgent deal info..."
                      : "Koi khaas requirement ho — jaise double-unit house, sun-facing, quiet street, ya cash/installment preference..."
                  }
                  value={form.details}
                  onChange={handleChange}
                  style={{ resize: "vertical" }}
                />
              </div>

              {/* Submit Row */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
                <div style={{ fontSize: "0.82rem", color: "#8899aa" }}>
                  📲 Submit karne par aapka message seedha <strong style={{ color: "#c8a750" }}>{DISPLAY_PHONE}</strong> (WhatsApp) par send hoga.
                </div>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ padding: "0.9rem 2rem", fontSize: "1rem", display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
                >
                  📲 Send Requirement on WhatsApp →
                </button>
              </div>
            </form>

            {submittedUrl && (
              <div style={{
                marginTop: "1.25rem",
                padding: "1rem 1.25rem",
                borderRadius: "12px",
                background: "rgba(34, 197, 94, 0.1)",
                border: "1px solid rgba(34, 197, 94, 0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
              }}>
                <div style={{ fontSize: "0.86rem", color: "#bbf7d0" }}>
                  ✅ Requirement ready! Agar WhatsApp auto-open nahi hua toh right side button par click karein.
                </div>
                <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                  <a
                    href={submittedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: "0.5rem 1rem",
                      borderRadius: "8px",
                      background: "#22c55e",
                      color: "#052e16",
                      fontWeight: 700,
                      fontSize: "0.84rem",
                      textDecoration: "none",
                    }}
                  >
                    Open WhatsApp Now ↗
                  </a>
                  <button
                    type="button"
                    onClick={copyMessage}
                    className="btn-secondary"
                    style={{ padding: "0.5rem 0.9rem", fontSize: "0.82rem" }}
                  >
                    {copied ? "✓ Copied!" : "Copy Message"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ─── ISLAMABAD SECTORS QUICK PICK ────────────────────────── */}
        <section id="sectors" style={{ scrollMarginTop: "84px", marginBottom: "3.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "1rem", flexWrap: "wrap", gap: "0.75rem" }}>
            <div>
              <div style={{ color: "#c8a750", fontSize: "0.75rem", fontWeight: 700, letterSpacing: "1.2px", textTransform: "uppercase" }}>
                PRIME ISLAMABAD LOCATIONS
              </div>
              <h2 style={{ fontSize: "1.4rem", fontWeight: 800 }}>Click Any Sector to Select in Form</h2>
            </div>
            <span style={{ color: "#8899aa", fontSize: "0.82rem" }}>CDA Sectors • DHA • Bahria • Private Societies</span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
            {FEATURED_SECTORS.map((sec) => (
              <button
                type="button"
                key={sec}
                onClick={() => pickFeaturedSector(sec)}
                style={{
                  padding: "0.55rem 1rem",
                  borderRadius: "10px",
                  background: form.sector === sec ? "rgba(200,167,80,0.18)" : "rgba(15, 25, 40, 0.85)",
                  border: `1px solid ${form.sector === sec ? "#c8a750" : "rgba(200,167,80,0.2)"}`,
                  color: form.sector === sec ? "#f3dc97" : "#e2e8f0",
                  fontWeight: 600,
                  fontSize: "0.84rem",
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
              >
                📍 {sec}
              </button>
            ))}
          </div>
        </section>

        {/* ─── CONTACT & FOOTER ────────────────────────────────────── */}
        <section
          id="contact"
          className="landing-contact-grid"
          style={{
            scrollMarginTop: "84px",
            background: "rgba(15, 25, 40, 0.85)",
            border: "1px solid rgba(200, 167, 80, 0.22)",
            borderRadius: "18px",
            padding: "2rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", flexWrap: "wrap" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Direct Deal Real Estate"
              style={{ height: "86px", width: "auto", objectFit: "contain" }}
            />
            <div>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 800, marginBottom: "0.3rem" }}>
                Direct Deal <span style={{ color: "#c8a750" }}>Real Estate</span>
              </h3>
              <p style={{ color: "#8899aa", fontSize: "0.86rem", lineHeight: 1.6 }}>
                Trusted Real Estate Advisory — Buy, Sell, Rent & Invest across Islamabad, Pakistan.
              </p>
            </div>
          </div>

          <div className="landing-contact-actions">
            <a
              href={`tel:+${WHATSAPP_NUMBER}`}
              style={{ color: "#f0f4f8", fontSize: "1.1rem", fontWeight: 800, textDecoration: "none" }}
            >
              📞 {DISPLAY_PHONE}
            </a>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: "0.55rem 1.1rem",
                  borderRadius: "8px",
                  background: "rgba(37,211,102,0.14)",
                  border: "1px solid rgba(37,211,102,0.35)",
                  color: "#4ade80",
                  fontWeight: 700,
                  fontSize: "0.84rem",
                  textDecoration: "none",
                }}
              >
                📲 Chat on WhatsApp
              </a>
              <Link
                href="/login"
                className="btn-secondary"
                style={{ textDecoration: "none", padding: "0.55rem 1.1rem", fontSize: "0.84rem" }}
              >
                🔐 Real Estate Agents Login
              </Link>
            </div>
          </div>
        </section>

        <footer style={{
          textAlign: "center",
          color: "#64748b",
          fontSize: "0.78rem",
          marginTop: "2rem",
        }}>
          © 2026 Direct Deal Real Estate — Islamabad Property Hub. All rights reserved.
        </footer>
      </main>
    </div>
  );
}
