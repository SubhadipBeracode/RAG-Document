import React from "react";
import { Host, Button } from "@expo/ui";

import { useTheme } from "../../context/ThemeContext";

/**
 * Shared ExpoKit (@expo/ui universal) button used across the app.
 * Renders the native Material 3 (Android) / SwiftUI (iOS) button,
 * tinted with the app primary color via the Host seedColor.
 *
 * Props:
 *  - label: string shown on the button (ignored when children are passed)
 *  - onPress, disabled, testID
 *  - variant: "filled" | "outlined" | "text"
 *  - fullWidth: stretch to the parent width
 *  - style: extra universal Button style (padding / width / height /
 *           backgroundColor / borderRadius / borderColor ...)
 *  - hostStyle: extra style for the wrapping Host
 */
export default function AppButton({
  label,
  onPress,
  variant = "filled",
  disabled = false,
  fullWidth = false,
  style,
  hostStyle,
  testID,
  children,
}) {
  const { colors, isDark } = useTheme();

  return (
    <Host
      matchContents={!fullWidth}
      colorScheme={isDark ? "dark" : "light"}
      seedColor={colors.userMessage}
      style={fullWidth ? [{ width: "100%" }, hostStyle] : hostStyle}
    >
      <Button
        label={label}
        onPress={onPress}
        variant={variant}
        disabled={disabled}
        testID={testID}
        style={style}
      >
        {children}
      </Button>
    </Host>
  );
}
