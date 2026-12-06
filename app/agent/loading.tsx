export default function AgentLoading() {
  return (
    <div style={{ padding: "2rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "2rem" }}>
        <div className="spinner" />
        <span style={{ color: "#8899aa", fontSize: "0.9rem" }}>Loading Inventory...</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
        {[1, 2, 3].map((i) => (
          <div key={i} className="card" style={{ height: "220px", opacity: 0.45 }} />
        ))}
      </div>
    </div>
  );
}
