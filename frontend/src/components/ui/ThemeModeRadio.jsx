import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Sun, Moon } from "lucide-react-native";

import { useTheme } from "../../context/ThemeContext";

/**
 * Light / Dark theme radio picker for iOS / web.
 * @expo/ui has no native RadioButton outside Jetpack Compose (Android),
 * so this mirrors the same radio behaviour with React Native rows.
 * Android uses ThemeModeRadio.android.jsx (ExpoKit RadioButton).
 */
export default function ThemeModeRadio() {
  const { colors, isDark, setThemeMode } = useTheme();

  const selected = isDark ? "dark" : "light";
  const options = [
    { value: "light", label: "Light mode", Icon: Sun },
    { value: "dark", label: "Dark mode", Icon: Moon },
  ];

  return (
    <View>
      {options.map(({ value, label, Icon }) => {
        const isSelected = value === selected;
        return (
          <Pressable
            key={value}
            style={styles.row}
            onPress={() => setThemeMode(value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected }}
          >
            <View style={styles.left}>
              <View
                style={[
                  styles.radio,
                  {
                    borderColor: isSelected
                      ? colors.userMessage
                      : colors.mutedText,
                  },
                ]}
              >
                {isSelected && (
                  <View
                    style={[
                      styles.radioDot,
                      { backgroundColor: colors.userMessage },
                    ]}
                  />
                )}
              </View>
              <Icon size={19} color={colors.primary} />
              <Text
                style={[
                  styles.label,
                  {
                    color: colors.text,
                    fontWeight: isSelected ? "600" : "400",
                  },
                ]}
              >
                {label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 54,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  label: {
    fontSize: 15,
  },
});
