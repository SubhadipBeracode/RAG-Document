import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from "react-native";
import { Host, Column, Button, Text as ExpoText, TextInput as ExpoTextInput } from "@expo/ui";
import { useSignIn, useSignUp } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { FileText, Sparkles, ShieldCheck } from "lucide-react-native";

import { useTheme } from "../context/ThemeContext";
import AppButton from "../components/ui/AppButton";

export default function SignInScreen() {
  const { colors, isDark } = useTheme();
  const router = useRouter();

  const { signIn, setActive: setActiveSignIn, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setActiveSignUp, isLoaded: signUpLoaded } = useSignUp();

  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pendingCode, setPendingCode] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    if (!signInLoaded) return;
    setError("");
    setLoading(true);

    try {
      const attempt = await signIn.create({
        identifier: email,
        password,
      });

      if (attempt.status === "complete") {
        await setActiveSignIn({ session: attempt.createdSessionId });
        router.replace("/documents");
      } else {
        setError("Could not sign in. Please check your details.");
      }
    } catch (err) {
      setError(err?.errors?.[0]?.message || "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!signUpLoaded) return;
    setError("");
    setLoading(true);

    try {
      await signUp.create({ emailAddress: email, password });
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setPendingCode(true);
    } catch (err) {
      setError(err?.errors?.[0]?.message || "Sign up failed");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!signUpLoaded) return;
    setError("");
    setLoading(true);

    try {
      const attempt = await signUp.attemptEmailAddressVerification({ code });

      if (attempt.status === "complete") {
        await setActiveSignUp({ session: attempt.createdSessionId });
        router.replace("/documents");
      } else {
        setError("Invalid code. Please try again.");
      }
    } catch (err) {
      setError(err?.errors?.[0]?.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (signUpMode) => {
    setIsSignUpMode(signUpMode);
    setPendingCode(false);
    setError("");
  };

  const inputStyle = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    width: "100%",
  };

  const buttonStyle = {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 16,
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "padding"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <Image
            source={require("../../assets/app.png")}
            style={styles.logo}
            resizeMode="cover"
          />

          <Text style={[styles.wordmark, { color: colors.text }]}>
            DocMind
          </Text>

          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            {pendingCode
              ? "Verify your email to finish signing up"
              : isSignUpMode
              ? "Create an account to chat with your PDFs"
              : "Sign in to chat with your PDFs"}
          </Text>

          {!pendingCode && (
            <View
              style={[
                styles.modeSwitch,
                { backgroundColor: colors.primaryLight },
              ]}
            >
              <View style={styles.modeSwitchHalf}>
                <AppButton
                  fullWidth
                  label="Sign In"
                  variant={isSignUpMode ? "text" : "filled"}
                  onPress={() => switchMode(false)}
                  disabled={loading}
                />
              </View>
              <View style={styles.modeSwitchHalf}>
                <AppButton
                  fullWidth
                  label="Sign Up"
                  variant={isSignUpMode ? "filled" : "text"}
                  onPress={() => switchMode(true)}
                  disabled={loading}
                />
              </View>
            </View>
          )}

          <Host
            matchContents={{ vertical: true }}
            colorScheme={isDark ? "dark" : "light"}
            seedColor={colors.userMessage}
            style={styles.formHost}
          >
            <Column spacing={12}>
              {!pendingCode ? (
                <>
                  <ExpoText
                    textStyle={{ color: colors.text, fontSize: 13, fontWeight: "600" }}
                  >
                    Email
                  </ExpoText>
                  <ExpoTextInput
                    style={inputStyle}
                    placeholder="you@example.com"
                    placeholderTextColor={colors.mutedText}
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    defaultValue={email}
                    onChangeText={setEmail}
                    onSubmitEditing={isSignUpMode ? handleSignUp : handleSignIn}
                  />

                  <ExpoText
                    textStyle={{ color: colors.text, fontSize: 13, fontWeight: "600" }}
                  >
                    Password
                  </ExpoText>
                  <ExpoTextInput
                    style={inputStyle}
                    placeholder="Enter your password"
                    placeholderTextColor={colors.mutedText}
                    secureTextEntry
                    autoComplete="password"
                    defaultValue={password}
                    onChangeText={setPassword}
                    onSubmitEditing={isSignUpMode ? handleSignUp : handleSignIn}
                  />

                  {!!error && (
                    <ExpoText textStyle={{ color: colors.danger, fontSize: 13 }}>
                      {error}
                    </ExpoText>
                  )}

                  <Button
                    label={
                      loading
                        ? "Please wait..."
                        : isSignUpMode
                        ? "Create account"
                        : "Sign in"
                    }
                    variant="filled"
                    onPress={isSignUpMode ? handleSignUp : handleSignIn}
                    disabled={loading}
                    style={buttonStyle}
                  />

                  <Button
                    label={
                      isSignUpMode
                        ? "Already have an account? Sign in"
                        : "Don't have an account? Sign up"
                    }
                    variant="text"
                    onPress={() => switchMode(!isSignUpMode)}
                    disabled={loading}
                  />
                </>
              ) : (
                <>
                  <ExpoText
                    textStyle={{ color: colors.secondaryText, fontSize: 14 }}
                  >
                    Enter the verification code sent to {email || "your email"}
                  </ExpoText>

                  <ExpoTextInput
                    style={inputStyle}
                    placeholder="Verification code"
                    placeholderTextColor={colors.mutedText}
                    keyboardType="number-pad"
                    defaultValue={code}
                    onChangeText={setCode}
                    onSubmitEditing={handleVerifyCode}
                  />

                  {!!error && (
                    <ExpoText textStyle={{ color: colors.danger, fontSize: 13 }}>
                      {error}
                    </ExpoText>
                  )}

                  <Button
                    label={loading ? "Verifying..." : "Verify code"}
                    variant="filled"
                    onPress={handleVerifyCode}
                    disabled={loading}
                    style={buttonStyle}
                  />

                  <Button
                    label="Back to sign up"
                    variant="text"
                    onPress={() => {
                      setPendingCode(false);
                      setError("");
                    }}
                    disabled={loading}
                  />
                </>
              )}
            </Column>
          </Host>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.features}>
            <View style={styles.feature}>
              <FileText size={15} color={colors.mutedText} />
              <Text style={[styles.featureText, { color: colors.mutedText }]}>
                Upload PDFs
              </Text>
            </View>
            <View style={styles.feature}>
              <Sparkles size={15} color={colors.mutedText} />
              <Text style={[styles.featureText, { color: colors.mutedText }]}>
                Source-aware answers
              </Text>
            </View>
            <View style={styles.feature}>
              <ShieldCheck size={15} color={colors.mutedText} />
              <Text style={[styles.featureText, { color: colors.mutedText }]}>
                Secure sign-in
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    borderWidth: 1,
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 22,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 6,
  },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 20,
    alignSelf: "center",
    marginBottom: 14,
  },
  wordmark: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.5,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 20,
  },
  modeSwitch: {
    flexDirection: "row",
    borderRadius: 999,
    padding: 4,
    marginBottom: 20,
  },
  modeSwitchHalf: {
    flex: 1,
  },
  formHost: {
    width: "100%",
  },
  divider: {
    height: 1,
    marginVertical: 18,
  },
  features: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  featureText: {
    fontSize: 12,
  },
});
