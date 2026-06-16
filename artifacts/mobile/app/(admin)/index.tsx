import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatCard } from "@/components/StatCard";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { get } from "@/services/api";
import type { Appointment, AppointmentStats, Doctor, Department } from "@/services/types";
import colors from "@/constants/colors";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface AdminStats extends AppointmentStats {
  totalDoctors: number;
  totalDepartments: number;
  totalPatients: number;
}

export default function AdminDashboardScreen() {
  const c = useColors();
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = React.useState(false);

  const { data: stats, refetch: refetchStats } = useQuery<AppointmentStats>({
    queryKey: ["admin-appt-stats"],
    queryFn: () => get("/appointments/stats"),
  });

  const { data: doctors } = useQuery<Doctor[]>({
    queryKey: ["doctors"],
    queryFn: () => get("/doctors?status=ACTIVE"),
  });

  const { data: departments } = useQuery<Department[]>({
    queryKey: ["departments"],
    queryFn: () => get("/departments"),
  });

  const { data: recentAppts, refetch: refetchAppts } = useQuery<{ appointments: Appointment[] }>({
    queryKey: ["admin-recent-appts"],
    queryFn: () => get("/appointments?limit=5"),
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchStats(), refetchAppts()]);
    setRefreshing(false);
  };

  const topPadding = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPadding = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  const formatDate = (d: string) => {
    const dt = new Date(d + "T00:00:00");
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const formatTime = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${ampm}`;
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[styles.container, { paddingTop: topPadding + 20, paddingBottom: bottomPadding + 90 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.greeting, { color: c.mutedForeground }]}>Admin Dashboard</Text>
          <Text style={[styles.userName, { color: c.foreground }]}>Welcome, {user?.name?.split(" ")[0]}</Text>
        </View>
        <View style={[styles.adminBadge, { backgroundColor: c.primaryLight, borderRadius: colors.radius - 4 }]}>
          <Feather name="shield" size={14} color={c.primary} />
          <Text style={[styles.adminBadgeText, { color: c.primary }]}>Admin</Text>
        </View>
      </View>

      {/* Stats Grid */}
      <Text style={[styles.sectionTitle, { color: c.foreground }]}>Overview</Text>
      <View style={styles.statsGrid}>
        <StatCard icon="users" label="Patients" value={stats?.total ?? "—"} color={c.primary} bgColor={c.primaryLight} />
        <StatCard icon="user-check" label="Doctors" value={doctors?.length ?? "—"} color={c.secondary} bgColor={c.secondaryLight} />
        <StatCard icon="activity" label="Departments" value={departments?.length ?? "—"} color="#8B5CF6" bgColor="#F5F3FF" />
        <StatCard icon="calendar" label="Today" value={stats?.today ?? "—"} color={c.success} bgColor={c.successLight} />
        <StatCard icon="clock" label="Upcoming" value={stats?.upcoming ?? "—"} color={c.warning} bgColor={c.warningLight} />
        <StatCard icon="check-circle" label="Completed" value={stats?.completed ?? "—"} color={c.success} bgColor={c.successLight} />
      </View>

      {/* Quick Links */}
      <Text style={[styles.sectionTitle, { color: c.foreground }]}>Quick Actions</Text>
      <View style={styles.quickLinks}>
        {[
          { icon: "users" as const, label: "Manage Doctors", route: "/(admin)/doctors" },
          { icon: "grid" as const, label: "Departments", route: "/(admin)/departments" },
          { icon: "calendar" as const, label: "All Appointments", route: "/(admin)/appointments" },
          { icon: "user" as const, label: "Patients", route: "/(admin)/patients" },
        ].map((item) => (
          <Pressable
            key={item.label}
            style={({ pressed }) => [
              styles.quickLink,
              { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius, opacity: pressed ? 0.8 : 1 },
            ]}
            onPress={() => router.push(item.route as never)}
          >
            <View style={[styles.quickLinkIcon, { backgroundColor: c.primaryLight }]}>
              <Feather name={item.icon} size={18} color={c.primary} />
            </View>
            <Text style={[styles.quickLinkText, { color: c.foreground }]}>{item.label}</Text>
            <Feather name="chevron-right" size={16} color={c.mutedForeground} />
          </Pressable>
        ))}
      </View>

      {/* Recent Appointments */}
      <Text style={[styles.sectionTitle, { color: c.foreground }]}>Recent Appointments</Text>
      {recentAppts?.appointments?.map((appt) => {
        const doc = appt.doctorId as Doctor;
        return (
          <View key={appt._id} style={[styles.apptRow, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.apptDoctor, { color: c.foreground }]} numberOfLines={1}>{doc?.name ?? "Dr. Unknown"}</Text>
              <Text style={[styles.apptTime, { color: c.mutedForeground }]}>
                {formatDate(appt.appointmentDate)} · {formatTime(appt.appointmentTime)}
              </Text>
            </View>
            <StatusBadge status={appt.status} />
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, gap: 12 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular" },
  userName: { fontSize: 24, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  adminBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 6 },
  adminBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", marginTop: 8 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickLinks: { gap: 10 },
  quickLink: { flexDirection: "row", alignItems: "center", padding: 14, borderWidth: 1, gap: 14 },
  quickLinkIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  quickLinkText: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  apptRow: { flexDirection: "row", alignItems: "center", padding: 14, borderWidth: 1, gap: 12 },
  apptDoctor: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  apptTime: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
});
