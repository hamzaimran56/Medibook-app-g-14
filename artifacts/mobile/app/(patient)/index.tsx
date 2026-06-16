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
import { AppointmentCard } from "@/components/AppointmentCard";
import { AppointmentCardSkeleton } from "@/components/ui/SkeletonLoader";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { get, patch } from "@/services/api";
import type { Appointment, AppointmentStats } from "@/services/types";
import colors from "@/constants/colors";

export default function PatientHomeScreen() {
  const c = useColors();
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery<AppointmentStats>({
    queryKey: ["appointment-stats"],
    queryFn: () => get("/appointments/stats"),
  });

  const { data: appointmentsData, isLoading: apptLoading, refetch: refetchAppts } = useQuery<{ appointments: Appointment[] }>({
    queryKey: ["recent-appointments"],
    queryFn: () => get("/appointments?limit=5&status=CONFIRMED"),
  });

  const [refreshing, setRefreshing] = React.useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchStats(), refetchAppts()]);
    setRefreshing(false);
  };

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const handleCancel = async (id: string) => {
    await patch(`/appointments/${id}/cancel`);
    refetchAppts();
    refetchStats();
  };

  const topPadding = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPadding = insets.bottom + (Platform.OS === "web" ? 34 : 0);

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
          <Text style={[styles.greeting, { color: c.mutedForeground }]}>{getGreeting()},</Text>
          <Text style={[styles.userName, { color: c.foreground }]} numberOfLines={1}>
            {user?.name?.split(" ")[0] ?? "Patient"} 👋
          </Text>
        </View>
        <View style={[styles.avatarCircle, { backgroundColor: c.primaryLight }]}>
          <Feather name="user" size={20} color={c.primary} />
        </View>
      </View>

      {/* Stats */}
      <Text style={[styles.sectionTitle, { color: c.foreground }]}>Overview</Text>
      <View style={styles.statsGrid}>
        <StatCard
          icon="calendar"
          label="Total"
          value={statsLoading ? "—" : stats?.total ?? 0}
          color={c.primary}
          bgColor={c.primaryLight}
        />
        <StatCard
          icon="clock"
          label="Upcoming"
          value={statsLoading ? "—" : stats?.upcoming ?? 0}
          color={c.secondary}
          bgColor={c.secondaryLight}
        />
        <StatCard
          icon="check-circle"
          label="Completed"
          value={statsLoading ? "—" : stats?.completed ?? 0}
          color={c.success}
          bgColor={c.successLight}
        />
        <StatCard
          icon="x-circle"
          label="Cancelled"
          value={statsLoading ? "—" : stats?.cancelled ?? 0}
          color={c.destructive}
          bgColor={c.destructiveLight}
        />
      </View>

      {/* Quick Actions */}
      <Text style={[styles.sectionTitle, { color: c.foreground }]}>Quick Actions</Text>
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            { backgroundColor: c.primary, borderRadius: colors.radius, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => router.push("/(patient)/doctors")}
        >
          <Feather name="search" size={20} color="#fff" />
          <Text style={styles.actionText}>Find Doctor</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            { backgroundColor: c.secondary, borderRadius: colors.radius, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => router.push("/(patient)/bookings")}
        >
          <Feather name="calendar" size={20} color="#fff" />
          <Text style={styles.actionText}>My Bookings</Text>
        </Pressable>
      </View>

      {/* Upcoming Appointments */}
      <Text style={[styles.sectionTitle, { color: c.foreground }]}>Upcoming Appointments</Text>
      {apptLoading ? (
        <>
          <AppointmentCardSkeleton />
          <AppointmentCardSkeleton />
        </>
      ) : appointmentsData?.appointments?.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
          <Feather name="calendar" size={32} color={c.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: c.foreground }]}>No upcoming appointments</Text>
          <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
            Book an appointment with a doctor to get started
          </Text>
        </View>
      ) : (
        appointmentsData?.appointments?.map((appt) => (
          <AppointmentCard key={appt._id} appointment={appt} onCancel={handleCancel} />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, gap: 12 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  greeting: { fontSize: 14, fontFamily: "Inter_400Regular" },
  userName: { fontSize: 24, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  avatarCircle: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", marginTop: 8 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  actions: { flexDirection: "row", gap: 12 },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 16 },
  actionText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  empty: { padding: 32, alignItems: "center", gap: 12, borderWidth: 1 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
