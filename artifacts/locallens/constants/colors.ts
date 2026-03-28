const ocean = "#0B4F6C";
const oceanLight = "#1A6F8A";
const sunset = "#FF6B35";
const sunsetLight = "#FF8C5A";
const palm = "#2D7D3A";
const palmLight = "#3EA64A";
const sand = "#F5E6C8";
const coral = "#E8735A";
const teal = "#00B4B4";
const gold = "#F4B942";

export const Colors = {
  ocean,
  oceanLight,
  sunset,
  sunsetLight,
  palm,
  palmLight,
  sand,
  coral,
  teal,
  gold,
  background: "#0A0E1A",
  surface: "#111827",
  surfaceLight: "#1F2937",
  border: "#2D3748",
  text: "#F7F8FA",
  textSecondary: "#9CA3AF",
  textMuted: "#6B7280",
  white: "#FFFFFF",
  black: "#000000",
  overlay: "rgba(0,0,0,0.5)",
  overlayLight: "rgba(0,0,0,0.3)",
  gradient: {
    ocean: [ocean, teal] as const,
    sunset: [sunset, gold] as const,
    hawaii: ["#FF6B35", "#FF8C5A", "#F4B942"] as const,
    dark: ["#0A0E1A", "#111827"] as const,
    card: ["rgba(11,79,108,0.8)", "rgba(0,180,180,0.4)"] as const,
  },
  tabBar: {
    active: sunset,
    inactive: "#6B7280",
    background: "rgba(10,14,26,0.95)",
  },
};

export default Colors;
