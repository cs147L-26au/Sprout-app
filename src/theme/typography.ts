import { StyleSheet } from "react-native";

export const fonts = {
  regular: "HostGrotesk_400Regular",
  medium: "HostGrotesk_500Medium",
  semibold: "HostGrotesk_600SemiBold",
} as const;

// Final Design System → Type. Tracking values are converted to RN points.
// Each fontFamily selects its own weight; no synthetic fontWeight is needed.
export const typography = StyleSheet.create({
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
});
