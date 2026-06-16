import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";
import { useRouter } from "expo-router";

export default function AdminSettingsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out", style: "destructive",
        onPress: async () => { setLoggingOut(true); await logout() ;router.replace("/(auth)/login");; setLoggingOut(false); },
      },
    ]);
  };

  const topPadding = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPadding = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  const MENU = [
    { icon: "bell" as const, label: "Notifications", onPress: () => Alert.alert("Coming Soon") },
    { icon: "shield" as const, label: "Security", onPress: () => Alert.alert("Coming Soon") },
    { icon: "file-text" as const, label: "Terms & Conditions", onPress: () => Alert.alert("Coming Soon") },
    { icon: "help-circle" as const, label: "Help & Support", onPress: () => Alert.alert("Coming Soon") },
    { icon: "info" as const, label: "About MediBook v1.0.0", onPress: () => Alert.alert("MediBook", "Hospital Appointment Booking System v1.0.0") },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{ paddingTop: topPadding + 16, paddingBottom: bottomPadding + 90, paddingHorizontal: 20, gap: 20 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: c.foreground }]}>Settings</Text>

      {/* Admin Profile Card */}
      <View style={[styles.profileCard, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
        <View style={[styles.avatar, { backgroundColor: c.primaryLight }]}>
          <Feather name="shield" size={28} color={c.primary} />
        </View>
        <View style={styles.profileInfo}>
          <Text style={[styles.name, { color: c.foreground }]}>{user?.name ?? "Admin"}</Text>
          <Text style={[styles.email, { color: c.mutedForeground }]}>{user?.email}</Text>
          <View style={[styles.adminBadge, { backgroundColor: c.primaryLight }]}>
            <Text style={[styles.adminBadgeText, { color: c.primary }]}>Administrator</Text>
          </View>
        </View>
      </View>

      {/* Menu */}
      <View style={[styles.menuCard, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
        {MENU.map((item, idx) => (
          <React.Fragment key={item.label}>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && { opacity: 0.7 }]}
              onPress={item.onPress}
            >
              <View style={[styles.menuIcon, { backgroundColor: c.muted }]}>
                <Feather name={item.icon} size={18} color={c.primary} />
              </View>
              <Text style={[styles.menuLabel, { color: c.foreground }]}>{item.label}</Text>
              <Feather name="chevron-right" size={18} color={c.mutedForeground} />
            </Pressable>
            {idx < MENU.length - 1 && <View style={[styles.separator, { backgroundColor: c.border }]} />}
          </React.Fragment>
        ))}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.logoutBtn,
          { backgroundColor: c.destructiveLight, borderRadius: colors.radius, opacity: pressed || loggingOut ? 0.7 : 1 },
        ]}
        onPress={handleLogout}
        disabled={loggingOut}
      >
        <Feather name="log-out" size={18} color={c.destructive} />
        <Text style={[styles.logoutText, { color: c.destructive }]}>
          {loggingOut ? "Signing out..." : "Sign Out"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  profileCard: { flexDirection: "row", alignItems: "center", padding: 16, borderWidth: 1, gap: 14 },
  avatar: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center" },
  profileInfo: { flex: 1, gap: 4 },
  name: { fontSize: 18, fontFamily: "Inter_700Bold" },
  email: { fontSize: 13, fontFamily: "Inter_400Regular" },
  adminBadge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  adminBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  menuCard: { borderWidth: 1, overflow: "hidden" },
  menuItem: { flexDirection: "row", alignItems: "center", padding: 16, gap: 14 },
  menuIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  menuLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  separator: { height: 1, marginLeft: 66 },
  logoutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, padding: 16 },
  logoutText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
