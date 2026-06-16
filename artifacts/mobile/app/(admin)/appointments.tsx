import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AppointmentCardSkeleton } from "@/components/ui/SkeletonLoader";
import { useColors } from "@/hooks/useColors";
import { get, patch } from "@/services/api";
import type { Appointment, AppointmentStatus, Doctor } from "@/services/types";
import colors from "@/constants/colors";

const STATUS_FILTERS: Array<{ key: string; label: string }> = [
  { key: "", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
];

const STATUS_ACTIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export default function AdminAppointmentsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");

  const { data, isLoading, refetch } = useQuery<{ appointments: Appointment[] }>({
    queryKey: ["admin-appointments", statusFilter],
    queryFn: () => get(`/appointments?limit=50${statusFilter ? `&status=${statusFilter}` : ""}`),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      patch(`/appointments/${id}/status`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-appointments"] });
      qc.invalidateQueries({ queryKey: ["admin-appt-stats"] });
    },
  });

  const formatDate = (d: string) => {
    const dt = new Date(d + "T00:00:00");
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const formatTime = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${ampm}`;
  };

  const topPadding = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPadding = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={[styles.header, { paddingTop: topPadding + 16, backgroundColor: c.background }]}>
        <Text style={[styles.title, { color: c.foreground }]}>Appointments</Text>
        <FlatList
          horizontal
          data={STATUS_FILTERS}
          keyExtractor={s => s.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => {
            const active = statusFilter === item.key;
            return (
              <Pressable
                onPress={() => setStatusFilter(item.key)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? c.primary : c.card,
                    borderColor: active ? c.primary : c.border,
                    borderRadius: 20,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? "#fff" : c.mutedForeground }]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>

      {isLoading ? (
        <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
          {[1, 2, 3].map(k => <AppointmentCardSkeleton key={k} />)}
        </View>
      ) : (
        <FlatList
          data={data?.appointments ?? []}
          keyExtractor={a => a._id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: bottomPadding + 90, gap: 10 }}
          renderItem={({ item }) => {
            const doc = item.doctorId as Doctor;
            const actions = STATUS_ACTIONS[item.status] ?? [];
            return (
              <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.docName, { color: c.foreground }]} numberOfLines={1}>{doc?.name ?? "Unknown"}</Text>
                    <Text style={[styles.dateTime, { color: c.mutedForeground }]}>
                      {formatDate(item.appointmentDate)} · {formatTime(item.appointmentTime)}
                    </Text>
                  </View>
                  <StatusBadge status={item.status} />
                </View>
                {actions.length > 0 && (
                  <View style={styles.actionsRow}>
                    {actions.map((s) => (
                      <Pressable
                        key={s}
                        onPress={() => statusMutation.mutate({ id: item._id, status: s })}
                        style={[
                          styles.actionChip,
                          {
                            backgroundColor: s === "CANCELLED" ? c.destructiveLight : c.primaryLight,
                            borderRadius: colors.radius - 4,
                          },
                        ]}
                      >
                        <Text style={[
                          styles.actionChipText,
                          { color: s === "CANCELLED" ? c.destructive : c.primary },
                        ]}>
                          {s === "CONFIRMED" ? "Confirm" : s === "COMPLETED" ? "Complete" : "Cancel"}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
              <Feather name="calendar" size={28} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>No appointments found</Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 12, gap: 12 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderWidth: 1 },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  card: { padding: 14, borderWidth: 1, gap: 12 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  docName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  dateTime: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 3 },
  actionsRow: { flexDirection: "row", gap: 8 },
  actionChip: { paddingHorizontal: 14, paddingVertical: 7 },
  actionChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  empty: { padding: 40, alignItems: "center", gap: 12, borderWidth: 1, marginTop: 20 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
