import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import colors from "@/constants/colors";

const MENU_ITEMS = [
  { icon: "bell" as const, label: "Notification Settings" },
  { icon: "shield" as const, label: "Privacy Policy" },
  { icon: "file-text" as const, label: "Terms & Conditions" },
  { icon: "help-circle" as const, label: "Contact Support" },
];

export default function ProfileScreen() {
  const c = useColors();
  const router = useRouter();
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            setLoggingOut(true);
            await logout();
            router.replace("/(auth)/login");
            setLoggingOut(false);
          },
        },
      ],
    );
  };

  const topPadding = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPadding = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{ paddingTop: topPadding + 16, paddingBottom: bottomPadding + 90, paddingHorizontal: 20, gap: 20 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: c.foreground }]}>Profile</Text>

      {/* Profile Card */}
      <View style={[styles.profileCard, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
        <View style={[styles.avatarLarge, { backgroundColor: c.primaryLight }]}>
          <Feather name="user" size={36} color={c.primary} />
        </View>
        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: c.foreground }]}>{user?.name ?? "Patient"}</Text>
          <Text style={[styles.profileEmail, { color: c.mutedForeground }]}>{user?.email}</Text>
          <Text style={[styles.profilePhone, { color: c.mutedForeground }]}>{user?.phone}</Text>
        </View>
        <Pressable
          style={[styles.editBtn, { backgroundColor: c.primaryLight, borderRadius: colors.radius - 4 }]}
          onPress={() => Alert.alert("Edit Profile", "Edit profile feature coming soon")}
        >
          <Feather name="edit-2" size={16} color={c.primary} />
        </Pressable>
      </View>

      {/* Stats */}
      <View style={[styles.statsCard, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
        <View style={styles.statItem}>
          <Feather name="activity" size={20} color={c.primary} />
          <Text style={[styles.statLabel, { color: c.mutedForeground }]}>Patient</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: c.border }]} />
        <View style={styles.statItem}>
          <Feather name="check-circle" size={20} color={c.success} />
          <Text style={[styles.statLabel, { color: c.mutedForeground }]}>Active Account</Text>
        </View>
      </View>

      {/* Menu */}
      <View style={[styles.menuCard, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
        {MENU_ITEMS.map((item, idx) => (
          <React.Fragment key={item.label}>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && { opacity: 0.7 }]}
              onPress={() => Alert.alert(item.label, "This feature is coming soon")}
            >
              <View style={[styles.menuIcon, { backgroundColor: c.muted }]}>
                <Feather name={item.icon} size={18} color={c.primary} />
              </View>
              <Text style={[styles.menuLabel, { color: c.foreground }]}>{item.label}</Text>
              <Feather name="chevron-right" size={18} color={c.mutedForeground} />
            </Pressable>
            {idx < MENU_ITEMS.length - 1 && <View style={[styles.separator, { backgroundColor: c.border }]} />}
          </React.Fragment>
        ))}
      </View>

      {/* Logout */}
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
  avatarLarge: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 18, fontFamily: "Inter_700Bold" },
  profileEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  profilePhone: { fontSize: 13, fontFamily: "Inter_400Regular" },
  editBtn: { padding: 10 },
  statsCard: { flexDirection: "row", padding: 16, borderWidth: 1, gap: 16 },
  statItem: { flex: 1, alignItems: "center", gap: 8 },
  statLabel: { fontSize: 12, fontFamily: "Inter_500Medium", textAlign: "center" },
  divider: { width: 1 },
  menuCard: { borderWidth: 1, overflow: "hidden" },
  menuItem: { flexDirection: "row", alignItems: "center", padding: 16, gap: 14 },
  menuIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  menuLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  separator: { height: 1, marginLeft: 66 },
  logoutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, padding: 16 },
  logoutText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
