import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/Button";
import { post } from "@/services/api";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";

export default function OtpVerifyScreen() {
  const c = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { email, otp: sentOtp } = useLocalSearchParams<{ email: string; otp: string }>();
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const refs = useRef<Array<TextInput | null>>([]);

  const handleDigit = (text: string, idx: number) => {
    const d = text.replace(/\D/g, "").slice(0, 1);
    const next = [...digits];
    next[idx] = d;
    setDigits(next);
    if (d && idx < 5) refs.current[idx + 1]?.focus();
    if (!d && idx > 0) refs.current[idx - 1]?.focus();
  };

  const otp = digits.join("");

  const handleVerify = async () => {
    if (otp.length !== 6) { setError("Enter the 6-digit OTP"); return; }
    setError("");
    setLoading(true);
    try {
      await post("/auth/verify-otp", { email, otp });
      router.push({ pathname: "/(auth)/reset-password", params: { email } });
    } catch {
      setError("Invalid or expired OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 24, paddingBottom: insets.bottom + 24 }]}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </Pressable>

        <View style={[styles.iconWrap, { backgroundColor: c.primaryLight }]}>
          <Feather name="shield" size={32} color={c.primary} />
        </View>

        <Text style={[styles.title, { color: c.foreground }]}>Check your email</Text>
        <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
          We sent a 6-digit code to{"\n"}
          <Text style={{ color: c.foreground, fontFamily: "Inter_600SemiBold" }}>{email}</Text>
        </Text>

        {sentOtp ? (
          <View style={[styles.devHint, { backgroundColor: c.warningLight }]}>
            <Feather name="info" size={14} color={c.warning} />
            <Text style={[styles.devText, { color: c.warning }]}>Dev mode OTP: {sentOtp}</Text>
          </View>
        ) : null}

        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: c.destructiveLight }]}>
            <Text style={[styles.errorText, { color: c.destructive }]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.otpRow}>
          {digits.map((d, i) => (
            <TextInput
              key={i}
              ref={(r) => { refs.current[i] = r; }}
              style={[
                styles.otpInput,
                {
                  borderColor: d ? c.primary : c.border,
                  backgroundColor: c.card,
                  color: c.foreground,
                  borderRadius: colors.radius - 4,
                },
              ]}
              value={d}
              onChangeText={(t) => handleDigit(t, i)}
              keyboardType="number-pad"
              maxLength={1}
              textAlign="center"
              selectTextOnFocus
            />
          ))}
        </View>

        <Button title="Verify OTP" onPress={handleVerify} loading={loading} fullWidth />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, gap: 20 },
  back: { alignSelf: "flex-start", padding: 4, marginBottom: 8 },
  iconWrap: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  subtitle: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 },
  devHint: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10 },
  devText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  errorBanner: { padding: 12, borderRadius: 10 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  otpRow: { flexDirection: "row", gap: 10, justifyContent: "center" },
  otpInput: {
    width: 48,
    height: 56,
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    borderWidth: 1.5,
  },
});
