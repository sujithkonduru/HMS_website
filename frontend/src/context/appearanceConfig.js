export const LIGHT_THEMES = [
  { id: "pure-white", name: "Pure White", mode: "light", swatch: "#0f766e", primary: "#0f766e", hover: "#115e59", surface: "#ffffff", raised: "#f1f5f9", background: "#f8fafc", text: "#172b3a", muted: "#526575", border: "#d8e1e8", onPrimary: "#ffffff", shadow: "rgba(15, 23, 42, .12)", chart: "#0f766e", grid: "#e5edf2", dark: false },
  { id: "sky-blue", name: "Sky Blue", mode: "light", swatch: "#0284c7", primary: "#075985", hover: "#0c4a6e", surface: "#ffffff", raised: "#eff8ff", background: "#f5faff", text: "#172d43", muted: "#526a80", border: "#d3e5f1", onPrimary: "#ffffff", shadow: "rgba(7, 89, 133, .14)", chart: "#0284c7", grid: "#dcecf5", dark: false },
  { id: "mint", name: "Mint", mode: "light", swatch: "#16a34a", primary: "#166534", hover: "#14532d", surface: "#ffffff", raised: "#effaf2", background: "#f6fcf7", text: "#19372a", muted: "#526d5d", border: "#d6e9db", onPrimary: "#ffffff", shadow: "rgba(22, 101, 52, .14)", chart: "#16a34a", grid: "#deeee2", dark: false },
  { id: "lavender", name: "Lavender", mode: "light", swatch: "#8b5cf6", primary: "#6d28d9", hover: "#5b21b6", surface: "#ffffff", raised: "#f5f2ff", background: "#faf8ff", text: "#302744", muted: "#675a7a", border: "#e4dcf2", onPrimary: "#ffffff", shadow: "rgba(109, 40, 217, .14)", chart: "#8b5cf6", grid: "#e9e2f5", dark: false },
  { id: "peach", name: "Peach", mode: "light", swatch: "#ea580c", primary: "#9a3412", hover: "#7c2d12", surface: "#ffffff", raised: "#fff4ed", background: "#fffaf6", text: "#3f2c24", muted: "#725c50", border: "#f0ddd1", onPrimary: "#ffffff", shadow: "rgba(154, 52, 18, .14)", chart: "#ea580c", grid: "#f1e5dc", dark: false },
  { id: "rose", name: "Rose", mode: "light", swatch: "#e11d48", primary: "#be123c", hover: "#9f1239", surface: "#ffffff", raised: "#fff1f4", background: "#fff8fa", text: "#402630", muted: "#765c67", border: "#efd9e0", onPrimary: "#ffffff", shadow: "rgba(190, 18, 60, .14)", chart: "#e11d48", grid: "#f2e0e5", dark: false },
  { id: "cream", name: "Cream", mode: "light", swatch: "#ca8a04", primary: "#854d0e", hover: "#713f12", surface: "#fffefa", raised: "#f8f3e8", background: "#fdfaf1", text: "#3b3325", muted: "#70654f", border: "#e9e0cd", onPrimary: "#ffffff", shadow: "rgba(133, 77, 14, .13)", chart: "#ca8a04", grid: "#eee7d8", dark: false },
  { id: "teal", name: "Teal", mode: "light", swatch: "#0d9488", primary: "#0f766e", hover: "#115e59", surface: "#ffffff", raised: "#eefaf8", background: "#f5fbfa", text: "#183a39", muted: "#52716f", border: "#d4e9e5", onPrimary: "#ffffff", shadow: "rgba(15, 118, 110, .14)", chart: "#0d9488", grid: "#dceeea", dark: false },
  { id: "light-slate", name: "Light Slate", mode: "light", swatch: "#64748b", primary: "#475569", hover: "#334155", surface: "#ffffff", raised: "#f1f5f9", background: "#f7f9fc", text: "#273646", muted: "#5a6b7a", border: "#d9e1e8", onPrimary: "#ffffff", shadow: "rgba(71, 85, 105, .14)", chart: "#64748b", grid: "#e3e9ef", dark: false },
];

export const DARK_THEMES = [
  { id: "midnight", name: "Midnight", mode: "dark", swatch: "#7dd3fc", primary: "#7dd3fc", hover: "#bae6fd", surface: "#141e30", raised: "#1c2a40", background: "#0b1220", text: "#f1f5f9", muted: "#b1bfd0", border: "#34445a", onPrimary: "#082f49", shadow: "rgba(0, 0, 0, .38)", chart: "#38bdf8", grid: "#2d3c50", dark: true },
  { id: "dark-blue", name: "Dark Blue", mode: "dark", swatch: "#60a5fa", primary: "#60a5fa", hover: "#93c5fd", surface: "#14243a", raised: "#1d304a", background: "#0b1728", text: "#eef5ff", muted: "#b1c2d8", border: "#354c69", onPrimary: "#10233b", shadow: "rgba(0, 0, 0, .4)", chart: "#60a5fa", grid: "#30445e", dark: true },
  { id: "dark-green", name: "Dark Green", mode: "dark", swatch: "#4ade80", primary: "#4ade80", hover: "#86efac", surface: "#14281f", raised: "#1d382a", background: "#0b1912", text: "#effcf3", muted: "#b3cbb9", border: "#365542", onPrimary: "#10321d", shadow: "rgba(0, 0, 0, .4)", chart: "#4ade80", grid: "#2b4635", dark: true },
  { id: "dark-purple", name: "Dark Purple", mode: "dark", swatch: "#c084fc", primary: "#c084fc", hover: "#d8b4fe", surface: "#261b37", raised: "#342448", background: "#170f22", text: "#f7f1ff", muted: "#c9b9d9", border: "#514064", onPrimary: "#32134e", shadow: "rgba(0, 0, 0, .42)", chart: "#c084fc", grid: "#463654", dark: true },
  { id: "dark-rose", name: "Dark Rose", mode: "dark", swatch: "#fb7185", primary: "#fb7185", hover: "#fda4af", surface: "#2a1b25", raised: "#3b2532", background: "#1a1017", text: "#fff1f3", muted: "#d0b9c1", border: "#59404c", onPrimary: "#4c0519", shadow: "rgba(0, 0, 0, .42)", chart: "#fb7185", grid: "#4b3440", dark: true },
  { id: "dark-teal", name: "Dark Teal", mode: "dark", swatch: "#2dd4bf", primary: "#2dd4bf", hover: "#5eead4", surface: "#132a2c", raised: "#1b3a3b", background: "#091b1d", text: "#edfffd", muted: "#aed0cd", border: "#315153", onPrimary: "#042f2e", shadow: "rgba(0, 0, 0, .4)", chart: "#2dd4bf", grid: "#2a4547", dark: true },
  { id: "charcoal", name: "Charcoal", mode: "dark", swatch: "#d1d5db", primary: "#d1d5db", hover: "#f3f4f6", surface: "#202226", raised: "#2a2d32", background: "#141518", text: "#f4f4f5", muted: "#c0c2c7", border: "#45484e", onPrimary: "#27292d", shadow: "rgba(0, 0, 0, .45)", chart: "#d1d5db", grid: "#3d4045", dark: true },
  { id: "dark-brown", name: "Dark Brown", mode: "dark", swatch: "#fbbf24", primary: "#fbbf24", hover: "#fcd34d", surface: "#30251c", raised: "#413225", background: "#1d1711", text: "#fff8ed", muted: "#d4c2aa", border: "#5a4733", onPrimary: "#451a03", shadow: "rgba(0, 0, 0, .42)", chart: "#fbbf24", grid: "#51412e", dark: true },
  { id: "dark-slate", name: "Dark Slate", mode: "dark", swatch: "#94a3b8", primary: "#94a3b8", hover: "#cbd5e1", surface: "#202b39", raised: "#2a3747", background: "#111923", text: "#f1f5f9", muted: "#bbc7d3", border: "#465567", onPrimary: "#1e293b", shadow: "rgba(0, 0, 0, .42)", chart: "#94a3b8", grid: "#3a4758", dark: true },
];

export const THEMES = [...LIGHT_THEMES, ...DARK_THEMES];

export const LEGACY_THEME_MIGRATIONS = {
  light: { mode: "light", theme: "pure-white" },
  dark: { mode: "dark", theme: "midnight" },
  blue: { mode: "light", theme: "sky-blue" },
  navy: { mode: "dark", theme: "dark-blue" },
  teal: { mode: "light", theme: "teal" },
  cyan: { mode: "light", theme: "sky-blue" },
  purple: { mode: "light", theme: "lavender" },
  indigo: { mode: "light", theme: "lavender" },
  rose: { mode: "light", theme: "rose" },
  burgundy: { mode: "light", theme: "rose" },
  green: { mode: "light", theme: "mint" },
  mint: { mode: "light", theme: "mint" },
  emerald: { mode: "light", theme: "mint" },
  orange: { mode: "light", theme: "peach" },
  amber: { mode: "light", theme: "cream" },
  slate: { mode: "light", theme: "light-slate" },
  gray: { mode: "light", theme: "light-slate" },
};

export const DEFAULT_PREFERENCES = {
  activeMode: "light",
  selectedLightTheme: "pure-white",
  selectedDarkTheme: "midnight",
  fontSize: "medium",
  sidebar: "expanded",
  layout: "comfortable",
  radius: 10,
  cardStyle: "elevated",
};
