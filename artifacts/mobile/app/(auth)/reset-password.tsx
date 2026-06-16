import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { post } from "@/services/api";
import { useColors } from "@/hooks/useColors";

export default function ResetPasswordScreen() {
  const c = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { email } = useLocalSearchParams<{ email: string }>();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleReset = async () => {
    if (!password || !confirmPassword) { setError("All fields are required"); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters"); return; }
    if (password !== confirmPassword) { setError("Passwords do not match"); return; }
    setError("");
    setLoading(true);
    try {
      await post("/auth/reset-password", { email, password, confirmPassword });
      setSuccess(true);
    } catch {
      setError("Failed to reset password. Please restart the process.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View style={[styles.successContainer, { backgroundColor: c.background, paddingTop: insets.top + 60 }]}>
        <View style={[styles.successIcon, { backgroundColor: c.successLight }]}>
          <Feather name="check-circle" size={40} color={c.success} />
        </View>
        <Text style={[styles.successTitle, { color: c.foreground }]}>Password reset!</Text>
        <Text style={[styles.successSub, { color: c.mutedForeground }]}>
          Your password has been reset successfully. Sign in with your new password.
        </Text>
        <Button title="Sign In" onPress={() => router.replace("/(auth)/login")} style={{ width: "100%" }} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 24, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: c.foreground }]}>New password</Text>
        <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
          Create a strong password for your account
        </Text>
        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: c.destructiveLight }]}>
            <Text style={[styles.errorText, { color: c.destructive }]}>{error}</Text>
          </View>
        ) : null}
        <View style={{ gap: 14 }}>
          <Input label="New Password" placeholder="Min. 8 characters" value={password} onChangeText={setPassword} secureTextEntry leftIcon="lock" />
          <Input label="Confirm Password" placeholder="Repeat new password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry leftIcon="lock" />
        </View>
        <Button title="Reset Password" onPress={handleReset} loading={loading} fullWidth />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 24, gap: 20 },
  back: { alignSelf: "flex-start", padding: 4, marginBottom: 8 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  subtitle: { fontSize: 15, fontFamily: "Inter_400Regular" },
  errorBanner: { padding: 12, borderRadius: 10 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  successContainer: { flex: 1, paddingHorizontal: 32, alignItems: "center", gap: 20 },
  successIcon: { width: 100, height: 100, borderRadius: 50, alignItems: "center", justifyContent: "center" },
  successTitle: { fontSize: 28, fontFamily: "Inter_700Bold", textAlign: "center" },
  successSub: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
});
