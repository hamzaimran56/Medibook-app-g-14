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
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function RegisterScreen() {
  const c = useColors();
  const router = useRouter();
  const { register } = useAuth();
  const insets = useSafeAreaInsets();

  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (key: keyof typeof form) => (val: string) => setForm(f => ({ ...f, [key]: val }));

  const handleRegister = async () => {
    if (!form.name || !form.email || !form.phone || !form.password) {
      setError("All fields are required");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await register(form);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Registration failed";
      setError(msg.includes("HTTP 409") || msg.includes("already") ? "Email or phone already registered" : msg);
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
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 24,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </Pressable>

        <View style={styles.header}>
          <Text style={[styles.title, { color: c.foreground }]}>Create account</Text>
          <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
            Join MediBook to book appointments
          </Text>
        </View>

        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: c.destructiveLight }]}>
            <Feather name="alert-circle" size={14} color={c.destructive} />
            <Text style={[styles.errorText, { color: c.destructive }]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.form}>
          <Input label="Full Name" placeholder="John Smith" value={form.name} onChangeText={update("name")} leftIcon="user" autoCapitalize="words" autoComplete="name" />
          <Input label="Email" placeholder="you@example.com" value={form.email} onChangeText={update("email")} keyboardType="email-address" leftIcon="mail" autoComplete="email" />
          <Input label="Phone Number" placeholder="+1 555 000 0000" value={form.phone} onChangeText={update("phone")} keyboardType="phone-pad" leftIcon="phone" autoComplete="tel" />
          <Input label="Password" placeholder="Min. 8 characters" value={form.password} onChangeText={update("password")} secureTextEntry leftIcon="lock" />
          <Input label="Confirm Password" placeholder="Repeat your password" value={form.confirmPassword} onChangeText={update("confirmPassword")} secureTextEntry leftIcon="lock" />
        </View>

        <View style={{ marginTop: 8 }}>
          <Button title="Create Account" onPress={handleRegister} loading={loading} fullWidth />
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: c.mutedForeground }]}>
            Already have an account?{" "}
          </Text>
          <Pressable onPress={() => router.push("/(auth)/login")}>
            <Text style={[styles.link, { color: c.primary }]}>Sign in</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 24, gap: 20 },
  back: { alignSelf: "flex-start", padding: 4, marginBottom: 8 },
  header: { gap: 6 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  subtitle: { fontSize: 15, fontFamily: "Inter_400Regular" },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
  },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  form: { gap: 14 },
  footer: { flexDirection: "row", justifyContent: "center", alignItems: "center" },
  footerText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  link: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
