import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React from "react";
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { get } from "@/services/api";
import type { User } from "@/services/types";
import colors from "@/constants/colors";

interface PatientWithStats extends User {
  totalAppointments: number;
}

export default function PatientsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { data: patients = [], isLoading } = useQuery<PatientWithStats[]>({
    queryKey: ["admin-patients"],
    queryFn: () => get("/users"),
  });

  const topPadding = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPadding = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={[styles.header, { paddingTop: topPadding + 16, backgroundColor: c.background }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={{ padding: 4 }}>
            <Feather name="arrow-left" size={22} color={c.foreground} />
          </Pressable>
          <Text style={[styles.title, { color: c.foreground }]}>Patients</Text>
        </View>
      </View>
      <FlatList
        data={patients}
        keyExtractor={p => p._id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: bottomPadding + 20, gap: 10 }}
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
            <View style={[styles.avatar, { backgroundColor: c.primaryLight }]}>
              <Feather name="user" size={20} color={c.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: c.foreground }]}>{item.name}</Text>
              <Text style={[styles.email, { color: c.mutedForeground }]}>{item.email}</Text>
              <Text style={[styles.phone, { color: c.mutedForeground }]}>{item.phone}</Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              <Text style={[styles.apptCount, { color: c.primary }]}>{item.totalAppointments}</Text>
              <Text style={[styles.apptLabel, { color: c.mutedForeground }]}>appts</Text>
              <View style={[styles.statusBadge, { backgroundColor: item.isActive ? c.successLight : c.destructiveLight }]}>
                <Text style={[styles.statusText, { color: item.isActive ? c.success : c.destructive }]}>
                  {item.isActive ? "Active" : "Disabled"}
                </Text>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={[styles.empty, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
            <Feather name="users" size={28} color={c.mutedForeground} />
            <Text style={[styles.emptyText, { color: c.mutedForeground }]}>No patients found</Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  title: { flex: 1, fontSize: 22, fontFamily: "Inter_700Bold" },
  row: { flexDirection: "row", alignItems: "center", padding: 14, borderWidth: 1, gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  email: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  phone: { fontSize: 12, fontFamily: "Inter_400Regular" },
  apptCount: { fontSize: 18, fontFamily: "Inter_700Bold" },
  apptLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  empty: { padding: 40, alignItems: "center", gap: 12, borderWidth: 1, marginTop: 20 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
