import React from "react";

import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";

import {
  FileText,
  MessageCircle,
  Settings,
  History
} from "lucide-react-native";

import {
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { useTheme } from "../context/ThemeContext";

const icons = {
  documents: FileText,
  chat: MessageCircle,
  chats: History,
  settings: Settings,
};

export default function AppTabBar({
  state,
  descriptors,
  navigation,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const styles = createStyles(colors);

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
    >
      <View style={styles.container}>
        {state.routes.map((route, index) => {
          //  console.log("TAB ROUTE:", route.name);
          if (route.name === "index") {
            return null;
          }
          const { options } =
            descriptors[route.key];

          const label =
            options.title || route.name;

          const isFocused =
            state.index === index;

          const Icon = icons[route.name];

          const onPress = () => {
            const event =
              navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });

            if (
              !isFocused &&
              !event.defaultPrevented
            ) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={onLongPress}
              style={[
                styles.tab,
                isFocused && styles.activeTab,
              ]}
            >
              <Icon
                size={19}
                strokeWidth={2}
                color={
                  isFocused
                    ? colors.primary
                    : colors.secondaryText
                }
              />


              {isFocused && (
                <Text
                  style={[
                    styles.label,
                    {
                      color: colors.primary,
                    },
                  ]}
                >
                  {label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    wrapper: {
      backgroundColor: colors.background,
      paddingHorizontal: 20,
      paddingTop: 8,
    },

    container: {
      height: 68,

      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-around",

      backgroundColor: colors.surface,

      borderWidth: 1,
      borderColor: colors.border,

      borderRadius: 38,

      paddingHorizontal: 6,
    },

    tab: {
      height: 44,

      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",

      paddingHorizontal: 15,

      borderRadius: 54,

      gap: 6,
    },

    activeTab: {
      backgroundColor: colors.primaryLight,
    },

    label: {
      fontSize: 20,
      fontWeight: "900",
      letterSpacing: -0.5,


    },
  });