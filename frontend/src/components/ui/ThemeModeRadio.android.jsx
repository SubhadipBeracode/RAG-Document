import React from "react";
import {
  Host,
  Column,
  Row,
  RadioButton,
  Text,
  useMaterialColors,
} from "@expo/ui/jetpack-compose";
import {
  selectable,
  selectableGroup,
  fillMaxWidth,
  height,
  padding,
} from "@expo/ui/jetpack-compose/modifiers";
import { useTheme } from "../../context/ThemeContext";

/**
 * Light / Dark theme picker built with the ExpoKit Jetpack Compose
 * RadioButton. Follows the recommended radio-group pattern: the whole
 * row is selectable (with the radioButton role) inside a
 * selectableGroup, so the full row + label is tappable.
 * Android only — iOS/web use ThemeModeRadio.jsx.
 */
export default function ThemeModeRadio() {
  const { isDark, setThemeMode, colors } = useTheme();
  const materialColors = useMaterialColors();

  const selected = isDark ? "dark" : "light";
  const options = [
    { value: "light", label: "Light mode" },
    { value: "dark", label: "Dark mode" },
  ];

  return (
    <Host
      matchContents={{ vertical: true }}
      colorScheme={isDark ? "dark" : "light"}
      seedColor={colors.userMessage}
      style={{ width: "100%" }}
    >
      <Column modifiers={[selectableGroup()]}>
        {options.map((option) => (
          <Row
            key={option.value}
            verticalAlignment="center"
            modifiers={[
              fillMaxWidth(),
              height(54),
              selectable(
                option.value === selected,
                () => setThemeMode(option.value),
                "radioButton"
              ),
              padding(4, 0, 4, 0),
            ]}
          >
            <RadioButton selected={option.value === selected} />
            <Text
              color={materialColors.onBackground}
              modifiers={[padding(14, 0, 0, 0)]}
            >
              {option.label}
            </Text>
          </Row>
        ))}
      </Column>
    </Host>
  );
}
