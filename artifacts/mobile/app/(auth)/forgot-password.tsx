import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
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

export default function ForgotPasswordScreen() {
  const c = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSend = async () => {
    if (!email) { setError("Email is required"); return; }
    setError("");
    setLoading(true);
    try {
      const res = await post<{ message: string; otp: string | null }>("/auth/forgot-password", { email: email.trim() });
      router.push({ pathname: "/(auth)/otp-verify", params: { email: email.trim(), otp: res.otp ?? "" } });
    } catch {
      setError("Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 24,
            paddingBottom: insets.bottom + 24,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </Pressable>

        <View style={[styles.iconWrap, { backgroundColor: c.primaryLight }]}>
          <Feather name="mail" size={32} color={c.primary} />
        </View>

        <Text style={[styles.title, { color: c.foreground }]}>Forgot password?</Text>
        <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
          Enter your email and we'll send an OTP to reset your password.
        </Text>

        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: c.destructiveLight }]}>
            <Text style={[styles.errorText, { color: c.destructive }]}>{error}</Text>
          </View>
        ) : null}

        <Input label="Email" placeholder="you@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" leftIcon="mail" />
        <Button title="Send OTP" onPress={handleSend} loading={loading} fullWidth />
        <Pressable onPress={() => router.push("/(auth)/login")} style={styles.backLink}>
          <Text style={[styles.backLinkText, { color: c.mutedForeground }]}>Back to sign in</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 24, gap: 20 },
  back: { alignSelf: "flex-start", padding: 4, marginBottom: 8 },
  iconWrap: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  subtitle: { fontSize: 15, fontFamily: "Inter_400Regular" },
  errorBanner: { padding: 12, borderRadius: 10 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  backLink: { alignItems: "center" },
  backLinkText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
