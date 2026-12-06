export default function AdminLoading() {
  return (
    <div style={{ padding: "2rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "2rem" }}>
        <div className="spinner" />
        <span style={{ color: "#8899aa", fontSize: "0.9rem" }}>Loading Admin Panel...</span>
      </div>
      <div className="stats-grid">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="stat-card" style={{ height: "86px", opacity: 0.45 }} />
        ))}
      </div>
    </div>
  );
}
