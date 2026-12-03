import { createContext, forwardRef, useContext, type ComponentRef } from "react";
import { Text, TextInput, type TextProps, type TextInputProps } from "react-native";
import { colors, metrics, typography } from "../theme";

/** Keep native accessibility scaling, with one shared cap for labels and inputs. */
const InsideText = createContext(false);
export const AppText = forwardRef<ComponentRef<typeof Text>, TextProps>(function AppText({ style, children, ...props }, ref) {
  const nested = useContext(InsideText);
  return <InsideText.Provider value={true}>
    <Text {...props} ref={ref} maxFontSizeMultiplier={metrics.maxFontSizeMultiplier}
      style={[!nested && typography.body, !nested && { color: colors.text.primary }, style]}>{children}</Text>
  </InsideText.Provider>;
});

export const AppTextInput = forwardRef<ComponentRef<typeof TextInput>, TextInputProps>(function AppTextInput({ style, ...props }, ref) {
  return <TextInput {...props} ref={ref} maxFontSizeMultiplier={metrics.maxFontSizeMultiplier}
    style={[typography.body, { color: colors.text.primary }, style]} />;
});
