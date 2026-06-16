import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DoctorCard } from "@/components/DoctorCard";
import { DoctorCardSkeleton } from "@/components/ui/SkeletonLoader";
import { useColors } from "@/hooks/useColors";
import { get } from "@/services/api";
import type { Department, Doctor } from "@/services/types";
import colors from "@/constants/colors";

export default function DoctorsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState<string | null>(null);

  const { data: doctors = [], isLoading: docLoading } = useQuery<Doctor[]>({
    queryKey: ["doctors"],
    queryFn: () => get("/doctors"),
  });

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["departments"],
    queryFn: () => get("/departments"),
  });

  const filtered = doctors.filter((d) => {
    const matchSearch = d.name.toLowerCase().includes(search.toLowerCase()) ||
      (typeof d.departmentId === "object" && d.departmentId.name.toLowerCase().includes(search.toLowerCase()));
    const matchDept = !selectedDept || (typeof d.departmentId === "object" && d.departmentId._id === selectedDept);
    return matchSearch && matchDept;
  });

  const topPadding = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding + 16, backgroundColor: c.background }]}>
        <Text style={[styles.title, { color: c.foreground }]}>Find Doctors</Text>

        {/* Search */}
        <View style={[styles.searchRow, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius - 2 }]}>
          <Feather name="search" size={18} color={c.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: c.foreground }]}
            placeholder="Search by name or specialty..."
            placeholderTextColor={c.mutedForeground}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <Pressable onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={c.mutedForeground} />
            </Pressable>
          ) : null}
        </View>

        {/* Department filter chips */}
        <FlatList
          horizontal
          data={[{ _id: null, name: "All" } as unknown as Department, ...departments]}
          keyExtractor={(d) => d._id ?? "all"}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => {
            const active = selectedDept === item._id || (!selectedDept && !item._id);
            return (
              <Pressable
                onPress={() => setSelectedDept(item._id ?? null)}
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
                  {item.name}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>

      {/* List */}
      {docLoading ? (
        <View style={styles.list}>
          {[1, 2, 3].map((k) => <DoctorCardSkeleton key={k} />)}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(d) => d._id}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 90 },
          ]}
          renderItem={({ item }) => <DoctorCard doctor={item} />}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
              <Feather name="users" size={32} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>No doctors found</Text>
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
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", paddingVertical: 2 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderWidth: 1 },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  list: { paddingHorizontal: 20, paddingTop: 12 },
  empty: { padding: 40, alignItems: "center", gap: 12, borderWidth: 1, marginTop: 20 },
  emptyText: { fontSize: 15, fontFamily: "Inter_500Medium" },
});
