const deepVoid = "#0D001A";
const violetDeep = "#1A0533";
const violetMid = "#2D1B69";
const neonGreen = "#00FF88";
const neonGreenDim = "#00D084";
const bloodRed = "#FF3B30";
const bloodRedLight = "#FF6B6B";
const eerieViolet = "#A78BFA";
const eerieVioletBright = "#C4B5FD";
const warnAmber = "#F59E0B";

export const Colors = {
  ocean: violetDeep,
  oceanLight: violetMid,
  sunset: bloodRed,
  sunsetLight: bloodRedLight,
  palm: neonGreenDim,
  palmLight: neonGreen,
  sand: "#E8D5FF",
  coral: bloodRedLight,
  teal: neonGreen,
  gold: eerieViolet,
  violet: "#7C3AED",
  neonGreen,
  neonGreenDim,
  bloodRed,
  bloodRedLight,
  eerieViolet,
  eerieVioletBright,
  warnAmber,
  background: "#080010",
  surface: "#0F0820",
  surfaceLight: "#1A1030",
  border: "#2D1B69",
  text: "#F0EAFF",
  textSecondary: "#9E8FC0",
  textMuted: "#6B5A8A",
  white: "#FFFFFF",
  black: "#000000",
  overlay: "rgba(0,0,0,0.6)",
  overlayLight: "rgba(0,0,0,0.35)",
  gradient: {
    ocean: [violetDeep, eerieViolet] as const,
    sunset: [bloodRed, bloodRedLight] as const,
    hawaii: ["#FF3B30", "#A78BFA", "#00FF88"] as const,
    dark: ["#080010", "#0F0820"] as const,
    card: ["rgba(26,5,51,0.9)", "rgba(167,139,250,0.3)"] as const,
  },
  tabBar: {
    active: eerieViolet,
    inactive: "#6B5A8A",
    background: "rgba(8,0,16,0.97)",
  },
};

export default Colors;
