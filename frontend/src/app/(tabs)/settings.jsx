import React from "react";

import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";

import {
  Moon,
  Sun,
  ChevronRight,
  LogOut,
} from "lucide-react-native";

import { useClerk } from "@clerk/clerk-expo";

import { useTheme } from "../../context/ThemeContext";

export default function SettingsScreen() {
  const {
    colors,
    isDark,
    toggleTheme,
  } = useTheme();

  const { signOut } = useClerk();

  const styles = createStyles(colors);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Settings
      </Text>

      <Text style={styles.sectionTitle}>
        Appearance
      </Text>

      <Pressable
        style={styles.settingRow}
        onPress={toggleTheme}
      >
        <View style={styles.leftContent}>
          <View style={styles.iconContainer}>
            {isDark ? (
              <Moon
                size={20}
                color={colors.primary}
              />
            ) : (
              <Sun
                size={20}
                color={colors.primary}
              />
            )}
          </View>

          <View>
            <Text style={styles.settingTitle}>
              Theme
            </Text>

            <Text style={styles.settingSubtitle}>
              {isDark ? "Dark mode" : "Light mode"}
            </Text>

          </View>

        </View>

        {/* <ChevronRight
          size={20}
          color={colors.secondaryText}
        /> */}
        <Text style={styles.settingSubtitle}>
          Tap to change
        </Text>
      </Pressable>

      <Text style={[styles.sectionTitle, { marginTop: 28 }]}>
        Account
      </Text>

      <Pressable
        style={styles.settingRow}
        onPress={() => signOut()}
      >
        <View style={styles.leftContent}>
          <View style={styles.iconContainer}>
            <LogOut
              size={20}
              color={colors.danger}
            />
          </View>

          <View>
            <Text style={styles.settingTitle}>
              Log Out
            </Text>

            <Text style={styles.settingSubtitle}>
              Sign out of your account
            </Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: 22,
      paddingTop: 40,
    },

    title: {
      fontSize: 27,
      fontWeight: "700",
      color: colors.text,
      letterSpacing: -0.5,
      marginBottom: 38,
    },

    sectionTitle: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.secondaryText,
      textTransform: "uppercase",
      letterSpacing: 0.6,
      marginBottom: 10,
    },

    settingRow: {
      minHeight: 72,

      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",

      paddingHorizontal: 14,

      backgroundColor: colors.card,

      borderWidth: 1,
      borderColor: colors.border,

      borderRadius:14,
    },

    leftContent: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },

    iconContainer: {
      width: 40,
      height: 40,

      alignItems: "center",
      justifyContent: "center",

      borderRadius: 11,

      backgroundColor: colors.primaryLight,
    },

    settingTitle: {
      fontSize: 15,
      fontWeight: "600",
      color: colors.text,
      marginBottom: 3,
    },

    settingSubtitle: {
      fontSize: 13,
      color: colors.secondaryText,
    },
  });