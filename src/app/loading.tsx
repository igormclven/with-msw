export default function Loading() {
  return (
    <div className="configuration-screen" aria-label="Loading page">
      <div className="configuration-card">
        <div className="skeleton" style={{ height: 18, width: "32%", marginBottom: 22 }} />
        <div className="skeleton" style={{ height: 58, width: "88%", marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 18, width: "70%" }} />
      </div>
    </div>
  );
}
