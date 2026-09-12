import React, { useEffect, useRef } from "react";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Animated,
  BackHandler,
} from "react-native";

import { useTheme } from "../context/ThemeContext";

export default function CustomAlert({
  visible,
  title,
  message,

  // 1-button mode
  buttonText = "OK",
  onButtonPress,

  // 2-button mode
  cancelText,
  confirmText,
  onCancel,
  onConfirm,

  // Optional
  destructive = false,
}) {
  const { colors } = useTheme();

  const scale = useRef(
    new Animated.Value(0.92)
  ).current;

  const opacity = useRef(
    new Animated.Value(0)
  ).current;

  const isTwoButton =
    !!cancelText && !!confirmText;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          damping: 18,
          stiffness: 220,
          mass: 0.8,
        }),

        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scale.setValue(0.92);
      opacity.setValue(0);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    const subscription =
      BackHandler.addEventListener(
        "hardwareBackPress",
        () => true
      );

    return () => {
      subscription.remove();
    };
  }, [visible]);

  const styles = createStyles(colors);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        if (isTwoButton && onCancel) {
          onCancel();
        } else if (onButtonPress) {
          onButtonPress();
        }
      }}
    >
      <Animated.View
        style={[
          styles.overlay,
          { opacity },
        ]}
      >
        <Animated.View
          style={[
            styles.alertContainer,
            { transform: [{ scale }] },
          ]}
        >
          <Text style={styles.title}>
            {title}
          </Text>

          {!!message && (
            <Text style={styles.message}>
              {message}
            </Text>
          )}

          {isTwoButton ? (
            <View style={styles.buttonRow}>
              <Pressable
                style={[
                  styles.button,
                  styles.cancelButton,
                ]}
                onPress={onCancel}
              >
                <Text
                  style={styles.cancelText}
                >
                  {cancelText}
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.button,
                  styles.confirmButton,
                  destructive &&
                    styles.destructiveButton,
                ]}
                onPress={onConfirm}
              >
                <Text
                  style={[
                    styles.confirmText,
                    destructive &&
                      styles.destructiveText,
                  ]}
                >
                  {confirmText}
                </Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={styles.singleButton}
              onPress={onButtonPress}
            >
              <Text
                style={styles.singleButtonText}
              >
                {buttonText}
              </Text>
            </Pressable>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 28,
      backgroundColor:
        "rgba(0, 0, 0, 0.55)",
    },

    alertContainer: {
      width: "100%",
      maxWidth: 360,
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 16,
      borderRadius: 20,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },

    title: {
      fontSize: 17,
      fontWeight: "700",
      color: colors.text,
      textAlign: "center",
    },

    message: {
      marginTop: 8,
      fontSize: 13,
      lineHeight: 20,
      color: colors.secondaryText,
      textAlign: "center",
    },

    singleButton: {
      marginTop: 18,
      height: 44,
      borderRadius: 32,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.border,
    },

    singleButtonText: {
      fontSize: 13,
      fontWeight: "700",
      color: "#FFFFFF",
    },

    buttonRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 18,
    },

    button: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },

    cancelButton: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },

    confirmButton: {
      backgroundColor: colors.primary,
    },

    destructiveButton: {
      backgroundColor: colors.danger,
    },

    cancelText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.text,
    },

    confirmText: {
      fontSize: 13,
      fontWeight: "700",
      color: "#FFFFFF",
    },

    destructiveText: {
      color: "#FFFFFF",
    },
  });