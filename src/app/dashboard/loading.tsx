import { Loader2 } from "lucide-react";

// Shown the moment a dashboard link is clicked. Every page renders on request
// (the root layout is force-dynamic), so without a loading boundary Next can't
// prefetch these routes and a click shows nothing until the server answers.
// Same spinner the pages show while their own data loads, so the handover is
// seamless.
export default function DashboardLoading() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "hsl(var(--bg))" }}>
      <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
    </div>
  );
}
