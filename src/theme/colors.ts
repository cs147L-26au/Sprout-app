// Final Design System → Color. Use semantic names instead of literal colors.
export const colors = {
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
  },
  action: { primary: "#141414" },
  state: {
    positiveBg: "#E5EEDF",
    positive: "#2F5D33",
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
