// Final Design System → Color. Use semantic names instead of literal colors.
export const colors = {
  brand: { forest: "#1F3A24" },
  bg: {
    page: "#F2F0EB",
    card: "#FFFFFF",
    inset: "#F5F3EE",
    plotEmpty: "#FCFBFA",
  },
  separator: "#EFEDE8",
  border: "#E3DFD6",
  text: {
    primary: "#141414",
    secondary: "#6E6A61",
    tertiary: "#9A968C",
    inverse: "#FFFFFF",
    accent: "#1F3A24",
    onBrand: "#FFFFFF",
    // Secondary and faint text on the forest-green header band.
    onBrandSecondary: "rgba(255, 255, 255, 0.78)",
    onBrandTertiary: "rgba(255, 255, 255, 0.60)",
  },
  action: { primary: "#1F3A24" },
  state: {
    positiveBg: "#E2EBDC",
    positive: "#2C5234",
    bloomBg: "#FBE7D9",
    bloom: "#9A4416",
    destructive: "#C8372B",
    alert: "#E4572E",
  },
  glass: {
    fill: "rgba(255, 255, 255, 0.42)",
    strong: "rgba(255, 255, 255, 0.78)",
  },
  overlay: { scrim: "rgba(0, 0, 0, 0.32)" },
  // Reference token only; inputs use the device's native keyboard.
  keyboard: { bg: "#D2D5DB" },
} as const;
