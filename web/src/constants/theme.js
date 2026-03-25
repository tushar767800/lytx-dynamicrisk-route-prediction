export const C = {
  bg: "#0f1923", surface: "#162030", surfaceAlt: "#1a2740",
  border: "#243044", borderLight: "#1e2c42",
  text: "#e8edf4", textMuted: "#8899b0", textDim: "#4a5e78",
  blue: "#4da3ff", blueDark: "#1a6dd4", blueBg: "rgba(77,163,255,0.1)",
  green: "#34d399", greenDark: "#059669", greenBg: "rgba(52,211,153,0.08)",
  red: "#ef4444", redBg: "rgba(239,68,68,0.08)",
  amber: "#f59e0b", amberBg: "rgba(245,158,11,0.08)",
  orange: "#f97316", teal: "#2dd4bf",
  // Driver mobile theme
  dBg: "#0f1e2d", dSurface: "#162638", dCard: "#1b2f44", dBorder: "#1e3a55",
  dAccent: "#4c84ff", dGreen: "#00b884", dMuted: "#6e8fa8", dCore: "#1b2431",
};

export const sevColor = s => s === "critical" ? C.red : s === "high" ? C.orange : s === "medium" ? C.amber : C.green;
export const riskColor = score => score >= 80 ? C.red : score >= 50 ? C.amber : C.green;
export const statusLabel = s => s === "in_transit" ? "In Transit" : s === "pre_trip" ? "Pre-Trip" : s;
export const statusColor = s => s === "in_transit" ? C.blue : s === "pre_trip" ? C.amber : C.textMuted;
