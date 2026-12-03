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
    errorBg: "#fff0ed",
    alert: "#E4572E",
  },
  glass: {
    fill: "rgba(255, 255, 255, 0.42)",
    strong: "rgba(255, 255, 255, 0.78)",
    subtle: "rgba(255,255,255,0.18)",
    border: "rgba(255,255,255,0.35)",
    shine: "rgba(255,255,255,0.85)",
  },
  overlay: { pending: "#00000010", tourBase: "rgba(10, 18, 10, 0.18)", tourSpotlight: "rgba(10, 18, 10, 0.50)", scrim: "rgba(0, 0, 0, 0.32)" },
  // Reference token only; inputs use the device's native keyboard.
  shadow: { black: "#000000", warm: "#29210A" },
  keyboard: { bg: "#D2D5DB" },
} as const;


export const fonts = {
  regular: "HostGrotesk_400Regular",
  medium: "HostGrotesk_500Medium",
  semibold: "HostGrotesk_600SemiBold",
} as const;

// Final Design System → Type. Tracking values are converted to RN points.
// Each fontFamily selects its own weight; no synthetic fontWeight is needed.
export const typography = {
  display: { fontFamily: fonts.semibold, fontSize: 30, lineHeight: 36, letterSpacing: -0.45 },
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.22 },
  titleSmall: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, letterSpacing: -0.09 },
  stat: { fontFamily: fonts.semibold, fontSize: 30, lineHeight: 36, letterSpacing: -0.45 },
  heading: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 20 },
  smallStrong: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14 },
  button: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20 },
} as const;

// Final Design System → Spacing and radius (Figma 1671:6249).
export const space = { xs: 4, sm: 8, md: 12, lg: 16, screen: 20, xl: 24, xxl: 32, section: 40 } as const;
export const radius = { brandMark: 40, inner: 8, card: 12, sheet: 16, popup: 28, full: 999 } as const;


// Component geometry and motion from DESIGN_SYSTEM.md. Keep exceptions named.
export const metrics = {
  cardGap: 14, plotGap: 6, plotInset: 6, plotColumns: 4, plotRows: 3,
  spriteColumns: 13, spriteRows: 16, popupInset: 10,
  buttonHeight: 52, smallButtonHeight: 34, glassButton: 40, tabBarHeight: 64,
  headerOverlap: 56, gardenTileWidth: 150, gardenPhotoAspectRatio: 150 / 112,
  heroAspectRatio: 402 / 184, featuredPhotoAspectRatio: 362 / 180,
  plantThumb: 44, listPhoto: 56, maxFontSizeMultiplier: 1.3,
  storyPreviewLines: 3, menuWidth: 232,
  popupArtHeight: 150, popupSpriteScale: 5, popupGrabberWidth: 36, popupGrabberHeight: 5,
} as const;
export const iconSize = { navigation: 22, row: 18, stat: 15 } as const;
export const motion = { popup: 220, page: 300 } as const;
export const opacity = { pressed: 0.65, disabled: 0.5 } as const;
export const shadows = {
  joined: { boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.06)' },
  popup: { boxShadow: '0px 12px 36px rgba(0, 0, 0, 0.14)' },
} as const;

export function spriteGeometry(square: number) {
  const scale = Math.max(0, Math.floor((square - metrics.plotInset * 2) / metrics.spriteRows));
  return { scale, width: metrics.spriteColumns * scale, height: metrics.spriteRows * scale };
}
export function plotGeometry(screenWidth: number) {
  const square = (screenWidth - 2 * space.screen - 2 * space.lg - (metrics.plotColumns - 1) * metrics.plotGap) / metrics.plotColumns;
  return { square, ...spriteGeometry(square) };
}
