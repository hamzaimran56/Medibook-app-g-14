import { Feather } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppointmentCard } from "@/components/AppointmentCard";
import { AppointmentCardSkeleton } from "@/components/ui/SkeletonLoader";
import { useColors } from "@/hooks/useColors";
import { get, patch } from "@/services/api";
import type { Appointment } from "@/services/types";
import colors from "@/constants/colors";

const TABS = [
  { key: "CONFIRMED", label: "Upcoming" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
];

export default function BookingsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState("CONFIRMED");
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, refetch } = useQuery<{ appointments: Appointment[] }>({
    queryKey: ["bookings", activeTab],
    queryFn: () => get(`/appointments?status=${activeTab}&limit=50`),
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleCancel = async (id: string) => {
    await patch(`/appointments/${id}/cancel`);
    qc.invalidateQueries({ queryKey: ["bookings"] });
    qc.invalidateQueries({ queryKey: ["appointment-stats"] });
  };

  const topPadding = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPadding = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={[styles.header, { paddingTop: topPadding + 16, backgroundColor: c.background }]}>
        <Text style={[styles.title, { color: c.foreground }]}>My Bookings</Text>
        <View style={[styles.tabs, { backgroundColor: c.muted, borderRadius: colors.radius }]}>
          {TABS.map((t) => (
            <Pressable
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={[
                styles.tab,
                { borderRadius: colors.radius - 2 },
                activeTab === t.key && { backgroundColor: c.card },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === t.key ? c.primary : c.mutedForeground },
                ]}
              >
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.list}>
          {[1, 2, 3].map((k) => <AppointmentCardSkeleton key={k} />)}
        </View>
      ) : (
        <FlatList
          data={data?.appointments ?? []}
          keyExtractor={(a) => a._id}
          contentContainerStyle={[styles.list, { paddingBottom: bottomPadding + 90 }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
          renderItem={({ item }) => (
            <AppointmentCard
              appointment={item}
              onCancel={activeTab === "CONFIRMED" ? handleCancel : undefined}
            />
          )}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
              <Feather name="calendar" size={32} color={c.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: c.foreground }]}>No appointments</Text>
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                {activeTab === "CONFIRMED"
                  ? "You have no upcoming appointments"
                  : `No ${activeTab.toLowerCase()} appointments`}
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 12, gap: 14 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  tabs: { flexDirection: "row", padding: 4, gap: 2 },
  tab: { flex: 1, paddingVertical: 8, alignItems: "center" },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  list: { paddingHorizontal: 20, paddingTop: 12 },
  empty: { padding: 40, alignItems: "center", gap: 10, borderWidth: 1, marginTop: 20 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
