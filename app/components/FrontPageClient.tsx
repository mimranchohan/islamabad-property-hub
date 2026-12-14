"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, Lock, MapPin, Phone } from "lucide-react";
import { ISLAMABAD_SECTORS, PROPERTY_TYPES, SECTOR_ZONES } from "@/lib/sectors-data";

interface SectorItem {
  id: string;
  name: string;
  zone: string;
}

const WHATSAPP_NUMBER = "923455300394";
const DISPLAY_PHONE = "+92-345-5300394";

const PURPOSES = [
  { value: "BUY", label: "Buy Property", sub: "Acquire an asset" },
  { value: "RENT", label: "Rent Property", sub: "Residential / Commercial lease" },
  { value: "SELL", label: "Sell Property", sub: "List an asset for sale" },
  { value: "RENT_OUT", label: "Lease Out", sub: "Offer property for rent" },
  { value: "INVEST", label: "Investment", sub: "Portfolio consultation" },
];

const QUICK_FEATURES = [
  "Corner",
  "Park Facing",
  "Main Boulevard",
  "Brand New",
  "CDA Transfer",
  "Possession Ready",
  "Gated Community",
  "Near Markaz",
];

const FEATURED_SECTORS = [
  "F-6", "F-7", "F-8", "F-10", "F-11",
  "E-7", "E-11", "G-11", "D-12", "B-17",
  "Blue Area", "DHA Phase 2", "Bahria Phase 7", "Gulberg Islamabad",
];

const inputLuxuryStyle: React.CSSProperties = {
  width: "100%",
  background: "#080c14",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  borderRadius: "8px",
  padding: "0.75rem 0.95rem",
  color: "#f4f6f9",
  fontSize: "0.9rem",
  outline: "none",
  transition: "border-color 0.2s ease, box-shadow 0.2s ease",
};

const labelLuxuryStyle: React.CSSProperties = {
  display: "block",
  color: "#94a3b8",
  fontSize: "0.72rem",
  fontWeight: 600,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  marginBottom: "0.45rem",
};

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
    timeline: "Immediate",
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
      `*DIRECT DEAL REAL ESTATE — CLIENT INQUIRY*`,
      `────────────────────────`,
      `*Purpose:* ${purposeObj?.label || form.purpose}`,
      `*Client Name:* ${form.clientName.trim()}`,
      `*Phone / WhatsApp:* ${form.clientPhone.trim()}`,
      form.clientEmail.trim() ? `*Email:* ${form.clientEmail.trim()}` : null,
      ``,
      `*Location (Islamabad):*`,
      `Sector / Society: ${chosenSector}${form.zone ? ` (${form.zone})` : ""}`,
      form.blockStreet.trim() ? `Block / Phase / Street: ${form.blockStreet.trim()}` : null,
      ``,
      `*Property Mandate:*`,
      `Type: ${typeLabel}`,
      `Area Size: ${form.areaSize} ${form.areaUnit}`,
      form.bedrooms ? `Bedrooms: ${form.bedrooms}` : null,
      form.condition ? `Condition: ${form.condition}` : null,
      `${isSeller ? "Asking Demand" : "Budget"}: ${form.price} ${form.priceUnit}`,
      `Timeline: ${form.timeline}`,
      selectedTags.length > 0 ? `Preferences: ${selectedTags.join(", ")}` : null,
      form.details.trim() ? `\n*Additional Notes:*\n${form.details.trim()}` : null,
      ``,
      `_Direct Deal Real Estate — Islamabad_`,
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
      // ignore clipboard errors
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      backgroundColor: "#070a10",
      color: "#f4f6f9",
      overflowX: "hidden",
    }}>
      {/* ─── HEADER ──────────────────────────────────────────────── */}
      <header style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "rgba(7, 10, 16, 0.88)",
        backdropFilter: "blur(16px)",
        borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
      }}>
        <div style={{
          maxWidth: "1180px",
          margin: "0 auto",
          padding: "0.85rem 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
        }}>
          {/* Brand Lockup */}
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.9rem", textDecoration: "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Direct Deal Real Estate"
              style={{ height: "46px", width: "auto", objectFit: "contain" }}
            />
            <div style={{ width: "1px", height: "28px", background: "rgba(255, 255, 255, 0.12)" }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "#f4f6f9", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                Direct Deal
              </div>
              <div style={{ fontSize: "0.68rem", color: "#c9a962", letterSpacing: "0.14em", textTransform: "uppercase" }}>
                Islamabad
              </div>
            </div>
          </Link>

          {/* Navigation & Agent Login */}
          <nav style={{ display: "flex", alignItems: "center", gap: "1.5rem", flexWrap: "wrap" }}>
            <a href="#requirement-form" style={{ color: "#94a3b8", fontSize: "0.85rem", textDecoration: "none", fontWeight: 500 }}>
              Submit Inquiry
            </a>
            <a href="#sectors" style={{ color: "#94a3b8", fontSize: "0.85rem", textDecoration: "none", fontWeight: 500 }}>
              Sectors
            </a>
            <a href="#contact" style={{ color: "#94a3b8", fontSize: "0.85rem", textDecoration: "none", fontWeight: 500 }}>
              Contact
            </a>
            <Link
              href="/login"
              style={{
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                padding: "0.55rem 1.05rem",
                borderRadius: "6px",
                border: "1px solid rgba(201, 169, 98, 0.45)",
                background: "rgba(201, 169, 98, 0.08)",
                color: "#e6cf96",
                fontSize: "0.82rem",
                fontWeight: 600,
                letterSpacing: "0.02em",
                transition: "all 0.2s ease",
              }}
            >
              <Lock size={14} />
              Real Estate Agents Login
            </Link>
          </nav>
        </div>
      </header>

      {/* ─── MAIN ────────────────────────────────────────────────── */}
      <main style={{ maxWidth: "1180px", margin: "0 auto", padding: "0 1.5rem 4.5rem" }}>

        {/* HERO */}
        <section className="landing-hero-grid">
          <div>
            <div style={{
              fontSize: "0.72rem",
              fontWeight: 700,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#c9a962",
              marginBottom: "1rem",
            }}>
              Private Real Estate Advisory &bull; Islamabad
            </div>

            <h1 style={{
              fontFamily: "var(--font-serif), Georgia, serif",
              fontSize: "clamp(2.25rem, 4.4vw, 3.5rem)",
              fontWeight: 600,
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
              color: "#f8fafc",
              marginBottom: "1.25rem",
            }}>
              Discreet, Direct Property Advisory Across Islamabad.
            </h1>

            <p style={{
              color: "#94a3b8",
              fontSize: "1rem",
              lineHeight: 1.75,
              marginBottom: "2rem",
              maxWidth: "540px",
            }}>
              Whether acquiring a residence, leasing commercial space, or listing a prime asset in CDA sectors, DHA, Bahria Town, or Gulberg — share your mandate below for immediate, direct consultation.
            </p>

            <div style={{ display: "flex", gap: "0.9rem", flexWrap: "wrap", alignItems: "center" }}>
              <a
                href="#requirement-form"
                style={{
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.85rem 1.6rem",
                  borderRadius: "6px",
                  background: "#c9a962",
                  color: "#070a10",
                  fontWeight: 700,
                  fontSize: "0.9rem",
                  letterSpacing: "0.02em",
                }}
              >
                Submit Requirement
                <ArrowUpRight size={16} />
              </a>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.85rem 1.4rem",
                  borderRadius: "6px",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                  background: "rgba(255, 255, 255, 0.02)",
                  color: "#e2e8f0",
                  fontWeight: 600,
                  fontSize: "0.88rem",
                }}
              >
                <Phone size={15} color="#c9a962" />
                {DISPLAY_PHONE}
              </a>
            </div>
          </div>

          {/* Architectural Brand Panel */}
          <div style={{
            background: "#0c121d",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            borderTop: "2px solid #c9a962",
            borderRadius: "12px",
            padding: "2.5rem 2rem",
            textAlign: "center",
          }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Direct Deal Real Estate — Buy / Sell / Invest"
              style={{ height: "160px", width: "auto", margin: "0 auto 1.75rem", objectFit: "contain" }}
            />
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "1rem",
              paddingTop: "1.25rem",
              borderTop: "1px solid rgba(255, 255, 255, 0.07)",
            }}>
              {[
                { title: "Acquire", desc: "Verified Homes & Plots" },
                { title: "Divest", desc: "Direct Market Reach" },
                { title: "Invest", desc: "Prime Islamabad Sectors" },
              ].map((item) => (
                <div key={item.title}>
                  <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#c9a962", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "0.2rem" }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: "0.74rem", color: "#8899aa", lineHeight: 1.4 }}>
                    {item.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── CLIENT REQUIREMENT & PROPERTY FORM ─────────────────── */}
        <section id="requirement-form" style={{ scrollMarginTop: "90px", marginBottom: "4rem" }}>
          <div style={{
            background: "#0c121d",
            border: "1px solid rgba(255, 255, 255, 0.09)",
            borderRadius: "14px",
            padding: "clamp(1.5rem, 3vw, 2.75rem)",
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: "1rem",
              paddingBottom: "1.75rem",
              marginBottom: "2rem",
              borderBottom: "1px solid rgba(255, 255, 255, 0.07)",
            }}>
              <div>
                <div style={{ fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "#c9a962", marginBottom: "0.4rem" }}>
                  Client Mandate Form
                </div>
                <h2 style={{
                  fontFamily: "var(--font-serif), Georgia, serif",
                  fontSize: "clamp(1.65rem, 2.8vw, 2.25rem)",
                  fontWeight: 600,
                  color: "#f8fafc",
                }}>
                  Submit Your Requirement or Property
                </h2>
              </div>
              <p style={{ color: "#8899aa", fontSize: "0.86rem", maxWidth: "420px", lineHeight: 1.6 }}>
                Provide your preferred Islamabad sector, area, and budget or asking price. Your brief is sent directly to our WhatsApp advisory desk.
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              {/* 01. Transaction Purpose */}
              <div style={{ marginBottom: "2rem" }}>
                <label style={labelLuxuryStyle}>01 &mdash; Transaction Type *</label>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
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
                          padding: "0.9rem 1rem",
                          borderRadius: "8px",
                          border: `1px solid ${active ? "#c9a962" : "rgba(255,255,255,0.08)"}`,
                          background: active ? "rgba(201, 169, 98, 0.1)" : "#080c14",
                          cursor: "pointer",
                          transition: "all 0.2s ease",
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: "0.88rem", color: active ? "#e8d29c" : "#f1f5f9", marginBottom: "0.2rem" }}>
                          {p.label}
                        </div>
                        <div style={{ fontSize: "0.74rem", color: "#64748b" }}>{p.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 02. Client Details & Location */}
              <div style={{ paddingTop: "1.75rem", borderTop: "1px solid rgba(255, 255, 255, 0.07)", marginBottom: "2rem" }}>
                <div style={{ ...labelLuxuryStyle, color: "#c9a962", marginBottom: "1rem" }}>
                  02 &mdash; Client Details &amp; Islamabad Location
                </div>

                <div className="landing-form-grid-3" style={{ marginBottom: "1rem" }}>
                  <div>
                    <label style={labelLuxuryStyle}>Full Name *</label>
                    <input
                      name="clientName"
                      style={inputLuxuryStyle}
                      placeholder="e.g. Tariq Mehmood"
                      value={form.clientName}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div>
                    <label style={labelLuxuryStyle}>Mobile / WhatsApp *</label>
                    <input
                      name="clientPhone"
                      type="tel"
                      style={inputLuxuryStyle}
                      placeholder="0300-1234567"
                      value={form.clientPhone}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div>
                    <label style={labelLuxuryStyle}>Email Address (Optional)</label>
                    <input
                      name="clientEmail"
                      type="email"
                      style={inputLuxuryStyle}
                      placeholder="name@company.com"
                      value={form.clientEmail}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="landing-form-grid-3">
                  <div>
                    <label style={labelLuxuryStyle}>Islamabad Zone</label>
                    <select name="zone" style={inputLuxuryStyle} value={form.zone} onChange={handleChange}>
                      <option value="">All Islamabad</option>
                      {zones.map((z) => <option key={z} value={z}>{z}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={labelLuxuryStyle}>Sector / Society *</label>
                    <select
                      name="sector"
                      style={inputLuxuryStyle}
                      value={form.sector}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select Sector / Society</option>
                      {filteredSectors.map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                      <option value="__custom__">Other / Specify Area</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelLuxuryStyle}>
                      {isSeller ? "Block / Phase / Street" : "Preferred Block / Phase (Optional)"}
                    </label>
                    <input
                      name="blockStreet"
                      style={inputLuxuryStyle}
                      placeholder={isSeller ? "e.g. Street 14, Block B" : "e.g. Phase 2, Near Markaz"}
                      value={form.blockStreet}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                {form.sector === "__custom__" && (
                  <div style={{ marginTop: "1rem" }}>
                    <label style={labelLuxuryStyle}>Specify Sector or Society *</label>
                    <input
                      name="customSector"
                      style={inputLuxuryStyle}
                      placeholder="e.g. TopCity-1, Mumtaz City, Park View City"
                      value={form.customSector}
                      onChange={handleChange}
                      required
                    />
                  </div>
                )}
              </div>

              {/* 03. Property Specifications */}
              <div style={{ paddingTop: "1.75rem", borderTop: "1px solid rgba(255, 255, 255, 0.07)", marginBottom: "2rem" }}>
                <div style={{ ...labelLuxuryStyle, color: "#c9a962", marginBottom: "1rem" }}>
                  03 &mdash; Property Specifications
                </div>

                <div className="landing-form-grid-4" style={{ marginBottom: "1rem" }}>
                  <div>
                    <label style={labelLuxuryStyle}>Property Type *</label>
                    <select name="propertyType" style={inputLuxuryStyle} value={form.propertyType} onChange={handleChange} required>
                      {PROPERTY_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={labelLuxuryStyle}>Area Size *</label>
                    <input
                      name="areaSize"
                      type="number"
                      step="any"
                      min="1"
                      style={inputLuxuryStyle}
                      placeholder="e.g. 10"
                      value={form.areaSize}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div>
                    <label style={labelLuxuryStyle}>Area Unit *</label>
                    <select name="areaUnit" style={inputLuxuryStyle} value={form.areaUnit} onChange={handleChange}>
                      <option value="MARLA">Marla</option>
                      <option value="KANAL">Kanal</option>
                      <option value="SQFT">Sq. Ft</option>
                      <option value="SQYD">Sq. Yd</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelLuxuryStyle}>Timeline</label>
                    <select name="timeline" style={inputLuxuryStyle} value={form.timeline} onChange={handleChange}>
                      <option value="Immediate">Immediate</option>
                      <option value="Within 1 Month">Within 1 Month</option>
                      <option value="Within 3 Months">Within 3 Months</option>
                      <option value="Long-Term Investment">Long-Term Investment</option>
                    </select>
                  </div>
                </div>

                <div className="landing-form-grid-4">
                  <div>
                    <label style={labelLuxuryStyle}>{isSeller ? "Asking Price *" : "Target Budget *"}</label>
                    <input
                      name="price"
                      type="number"
                      step="any"
                      min="1"
                      style={inputLuxuryStyle}
                      placeholder={isSeller ? "e.g. 8.5" : "e.g. 5"}
                      value={form.price}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div>
                    <label style={labelLuxuryStyle}>Price Unit *</label>
                    <select name="priceUnit" style={inputLuxuryStyle} value={form.priceUnit} onChange={handleChange}>
                      <option value="CRORE">Crore (PKR)</option>
                      <option value="LAKH">Lakh (PKR)</option>
                      <option value="PKR">PKR (Exact)</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelLuxuryStyle}>Bedrooms</label>
                    <select name="bedrooms" style={inputLuxuryStyle} value={form.bedrooms} onChange={handleChange}>
                      <option value="">Any / Not Applicable</option>
                      <option value="Studio">Studio</option>
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={`${n}+`}>{n}+ Bedrooms</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={labelLuxuryStyle}>Condition / Furnishing</label>
                    <select name="condition" style={inputLuxuryStyle} value={form.condition} onChange={handleChange}>
                      <option value="">Any</option>
                      <option value="Brand New">Brand New</option>
                      <option value="Furnished">Furnished</option>
                      <option value="Semi-Furnished">Semi-Furnished</option>
                      <option value="Unfurnished">Unfurnished</option>
                      <option value="Grey Structure">Grey Structure</option>
                      <option value="Possession Plot">Possession Plot</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 04. Preferences & Notes */}
              <div style={{ paddingTop: "1.75rem", borderTop: "1px solid rgba(255, 255, 255, 0.07)", marginBottom: "2rem" }}>
                <div style={{ ...labelLuxuryStyle, color: "#c9a962", marginBottom: "0.75rem" }}>
                  04 &mdash; Key Preferences &amp; Notes
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: "1.1rem" }}>
                  {QUICK_FEATURES.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        style={{
                          padding: "0.4rem 0.85rem",
                          borderRadius: "6px",
                          border: `1px solid ${active ? "#c9a962" : "rgba(255,255,255,0.09)"}`,
                          background: active ? "rgba(201,169,98,0.12)" : "#080c14",
                          color: active ? "#e8d29c" : "#94a3b8",
                          fontSize: "0.78rem",
                          fontWeight: 500,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                          transition: "all 0.15s ease",
                        }}
                      >
                        {active && <Check size={12} />}
                        {tag}
                      </button>
                    );
                  })}
                </div>

                <label style={labelLuxuryStyle}>
                  {isSeller ? "Property Description & Demand Notes" : "Additional Requirements"}
                </label>
                <textarea
                  name="details"
                  rows={3}
                  style={{ ...inputLuxuryStyle, resize: "vertical" }}
                  placeholder={
                    isSeller
                      ? "Share exact plot/house specifications, street details, frontage, or rental yield..."
                      : "Share any specific preferences such as double-unit design, sun orientation, or payment terms..."
                  }
                  value={form.details}
                  onChange={handleChange}
                />
              </div>

              {/* Submit Row */}
              <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
                paddingTop: "1.5rem",
                borderTop: "1px solid rgba(255, 255, 255, 0.07)",
              }}>
                <div style={{ fontSize: "0.82rem", color: "#8899aa" }}>
                  Direct WhatsApp Desk: <strong style={{ color: "#e2e8f0" }}>{DISPLAY_PHONE}</strong>
                </div>
                <button
                  type="submit"
                  style={{
                    padding: "0.9rem 2rem",
                    borderRadius: "6px",
                    border: "none",
                    background: "#c9a962",
                    color: "#070a10",
                    fontWeight: 700,
                    fontSize: "0.92rem",
                    letterSpacing: "0.02em",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  Send Inquiry via WhatsApp
                  <ArrowUpRight size={16} />
                </button>
              </div>
            </form>

            {submittedUrl && (
              <div style={{
                marginTop: "1.25rem",
                padding: "1rem 1.25rem",
                borderRadius: "8px",
                background: "rgba(201, 169, 98, 0.08)",
                border: "1px solid rgba(201, 169, 98, 0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
              }}>
                <div style={{ fontSize: "0.86rem", color: "#e8d29c" }}>
                  Your inquiry has been prepared for WhatsApp.
                </div>
                <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                  <a
                    href={submittedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: "0.5rem 1rem",
                      borderRadius: "6px",
                      background: "#c9a962",
                      color: "#070a10",
                      fontWeight: 700,
                      fontSize: "0.82rem",
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                    }}
                  >
                    Open WhatsApp
                    <ArrowUpRight size={14} />
                  </a>
                  <button
                    type="button"
                    onClick={copyMessage}
                    style={{
                      padding: "0.5rem 0.9rem",
                      borderRadius: "6px",
                      border: "1px solid rgba(255,255,255,0.16)",
                      background: "transparent",
                      color: "#e2e8f0",
                      fontSize: "0.82rem",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                    }}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? "Copied" : "Copy Summary"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ─── ISLAMABAD COVERAGE ──────────────────────────────────── */}
        <section id="sectors" style={{ scrollMarginTop: "90px", marginBottom: "4rem" }}>
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            marginBottom: "1.25rem",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}>
            <div>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "#c9a962", marginBottom: "0.35rem" }}>
                Coverage Across Islamabad
              </div>
              <h2 style={{ fontFamily: "var(--font-serif), Georgia, serif", fontSize: "1.75rem", fontWeight: 600 }}>
                Select a Sector or Society
              </h2>
            </div>
            <span style={{ color: "#64748b", fontSize: "0.82rem" }}>
              Select any location to pre-fill the inquiry form
            </span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
            {FEATURED_SECTORS.map((sec) => {
              const active = form.sector === sec;
              return (
                <button
                  type="button"
                  key={sec}
                  onClick={() => pickFeaturedSector(sec)}
                  style={{
                    padding: "0.6rem 1.05rem",
                    borderRadius: "6px",
                    background: active ? "rgba(201,169,98,0.12)" : "#0c121d",
                    border: `1px solid ${active ? "#c9a962" : "rgba(255,255,255,0.08)"}`,
                    color: active ? "#e8d29c" : "#cbd5e1",
                    fontWeight: 500,
                    fontSize: "0.84rem",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    transition: "all 0.15s ease",
                  }}
                >
                  <MapPin size={13} color="#c9a962" />
                  {sec}
                </button>
              );
            })}
          </div>
        </section>

        {/* ─── CORPORATE CONTACT & FOOTER ──────────────────────────── */}
        <section
          id="contact"
          className="landing-contact-grid"
          style={{
            scrollMarginTop: "90px",
            background: "#0c121d",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            borderRadius: "14px",
            padding: "2.25rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", flexWrap: "wrap" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Direct Deal Real Estate"
              style={{ height: "78px", width: "auto", objectFit: "contain" }}
            />
            <div>
              <h3 style={{
                fontFamily: "var(--font-serif), Georgia, serif",
                fontSize: "1.4rem",
                fontWeight: 600,
                marginBottom: "0.3rem",
                color: "#f8fafc",
              }}>
                Direct Deal Real Estate
              </h3>
              <p style={{ color: "#8899aa", fontSize: "0.86rem", lineHeight: 1.6 }}>
                Islamabad, Pakistan &bull; Buy &bull; Sell &bull; Lease &bull; Invest
              </p>
            </div>
          </div>

          <div className="landing-contact-actions">
            <a
              href={`tel:+${WHATSAPP_NUMBER}`}
              style={{
                color: "#f8fafc",
                fontSize: "1.1rem",
                fontWeight: 700,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <Phone size={16} color="#c9a962" />
              {DISPLAY_PHONE}
            </a>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: "0.58rem 1.1rem",
                  borderRadius: "6px",
                  background: "#c9a962",
                  color: "#070a10",
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                }}
              >
                WhatsApp Consultation
                <ArrowUpRight size={14} />
              </a>
              <Link
                href="/login"
                style={{
                  textDecoration: "none",
                  padding: "0.58rem 1.1rem",
                  borderRadius: "6px",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                  color: "#e2e8f0",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <Lock size={13} color="#c9a962" />
                Real Estate Agents Login
              </Link>
            </div>
          </div>
        </section>

        <footer style={{
          textAlign: "center",
          color: "#64748b",
          fontSize: "0.78rem",
          marginTop: "2rem",
          letterSpacing: "0.02em",
        }}>
          &copy; 2026 Direct Deal Real Estate. All rights reserved.
        </footer>
      </main>
    </div>
  );
}
