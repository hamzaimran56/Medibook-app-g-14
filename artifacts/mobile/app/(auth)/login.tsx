import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState,useEffect } from "react";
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


export default function LoginScreen() {
  const c = useColors();
  const router = useRouter();
  // const { login } = useAuth();
  const { login, user } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

//   useEffect(() => {
//   if (!user) return;

//   if (user.role === "ADMIN") {
//     router.replace("/(admin)");
//   } else {
//     router.replace("/(patient)");
//   }
// }, [user]);


  const handleLogin = async () => {
    if (!email || !password) {
      setError("Email and password are required");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Login failed. Please try again.";
      setError(msg.includes("HTTP") ? "Invalid email or password" : msg);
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
        <View style={styles.header}>
          <View style={[styles.logoWrap, { backgroundColor: c.primaryLight }]}>
            <Feather name="activity" size={32} color={c.primary} />
          </View>
          <Text style={[styles.appName, { color: c.primary }]}>MediBook</Text>
          <Text style={[styles.tagline, { color: c.mutedForeground }]}>
            Hospital Appointment Booking
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={[styles.title, { color: c.foreground }]}>Welcome back</Text>
          <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
            Sign in to your account
          </Text>

          {error ? (
            <View style={[styles.errorBanner, { backgroundColor: c.destructiveLight }]}>
              <Feather name="alert-circle" size={14} color={c.destructive} />
              <Text style={[styles.errorText, { color: c.destructive }]}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <Input
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              leftIcon="mail"
              autoComplete="email"
            />
            <Input
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              leftIcon="lock"
            />
          </View>

          <Pressable onPress={() => router.push("/(auth)/forgot-password")} style={styles.forgotWrap}>
            <Text style={[styles.forgot, { color: c.primary }]}>Forgot password?</Text>
          </Pressable>

          <Button title="Sign In" onPress={handleLogin} loading={loading} fullWidth />
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: c.mutedForeground }]}>
            Don't have an account?{" "}
          </Text>
          <Pressable onPress={() => router.push("/(auth)/register")}>
            <Text style={[styles.link, { color: c.primary }]}>Register</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 24 },
  header: { alignItems: "center", marginBottom: 40 },
  logoWrap: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  appName: { fontSize: 32, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  tagline: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: 4 },
  card: { gap: 16 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  subtitle: { fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 4 },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
  },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  form: { gap: 14 },
  forgotWrap: { alignSelf: "flex-end" },
  forgot: { fontSize: 13, fontFamily: "Inter_500Medium" },
  footer: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: 32 },
  footerText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  link: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
