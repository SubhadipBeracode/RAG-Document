import React from "react";

import { View, Text, StyleSheet } from "react-native";

import { Palette, LogOut } from "lucide-react-native";

import { useClerk } from "@clerk/clerk-expo";

import { useTheme } from "../../context/ThemeContext";
import AppButton from "../../components/ui/AppButton";
import ThemeModeRadio from "../../components/ui/ThemeModeRadio";

export default function SettingsScreen() {
  const { colors, isDark } = useTheme();

  const { signOut } = useClerk();

  const styles = createStyles(colors);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>

      <Text style={styles.sectionTitle}>Appearance</Text>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.iconContainer}>
            <Palette size={20} color={colors.primary} />
          </View>
          <View>
            <Text style={styles.settingTitle}>Theme</Text>
            <Text style={styles.settingSubtitle}>
              {isDark ? "Dark mode" : "Light mode"}
            </Text>
          </View>
        </View>

        <ThemeModeRadio />
      </View>

      <Text style={[styles.sectionTitle, { marginTop: 28 }]}>Account</Text>

      <View style={styles.logoutRow}>
        <View style={styles.iconContainerDanger}>
          <LogOut size={20} color={colors.danger} />
        </View>
        <View style={styles.logoutText}>
          <Text style={styles.settingTitle}>Log Out</Text>
          <Text style={styles.settingSubtitle}>
            Sign out of your account
          </Text>
        </View>
      </View>

      <AppButton
        fullWidth
        label="Log Out"
        variant="outlined"
        onPress={() => signOut()}
        hostStyle={{ marginTop: 12 }}
        style={{
          paddingVertical: 12,
          borderRadius: 14,
          borderColor: colors.danger,
        }}
      />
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

    card: {
      paddingHorizontal: 14,
      paddingVertical: 14,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
    },

    cardHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingBottom: 8,
    },

    logoutRow: {
      minHeight: 72,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 14,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
    },

    logoutText: {
      flex: 1,
    },

    iconContainer: {
      width: 40,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 11,
      backgroundColor: colors.primaryLight,
    },

    iconContainerDanger: {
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
