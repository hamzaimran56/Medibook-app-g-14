import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, FlatList, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useColors } from "@/hooks/useColors";
import { del, get, post, put } from "@/services/api";
import type { Department } from "@/services/types";
import colors from "@/constants/colors";

export default function DepartmentsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editDept, setEditDept] = useState<Department | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });

  const { data: departments = [], isLoading } = useQuery<Department[]>({
    queryKey: ["admin-departments"],
    queryFn: () => get("/departments/all"),
  });

  const saveMutation = useMutation({
    mutationFn: (data: object) => editDept ? put(`/departments/${editDept._id}`, data) : post("/departments", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-departments"] });
      qc.invalidateQueries({ queryKey: ["departments"] });
      setShowModal(false);
      setEditDept(null);
      setForm({ name: "", description: "" });
    },
    onError: (e: Error) => Alert.alert("Error", e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/departments/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-departments"] });
      qc.invalidateQueries({ queryKey: ["departments"] });
    },
  });

  const openAdd = () => { setEditDept(null); setForm({ name: "", description: "" }); setShowModal(true); };
  const openEdit = (d: Department) => { setEditDept(d); setForm({ name: d.name, description: d.description }); setShowModal(true); };
  const handleDelete = (d: Department) => {
    Alert.alert("Delete", `Delete department "${d.name}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteMutation.mutate(d._id) },
    ]);
  };

  const topPadding = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPadding = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={[styles.header, { paddingTop: topPadding + 16, backgroundColor: c.background }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={{ padding: 4 }}>
            <Feather name="arrow-left" size={22} color={c.foreground} />
          </Pressable>
          <Text style={[styles.title, { color: c.foreground }]}>Departments</Text>
          <Button title="Add" size="sm" onPress={openAdd} />
        </View>
      </View>

      <FlatList
        data={departments}
        keyExtractor={d => d._id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: bottomPadding + 20, gap: 10 }}
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
            <View style={[styles.rowIcon, { backgroundColor: c.primaryLight }]}>
              <Feather name="grid" size={18} color={c.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.deptName, { color: c.foreground }]}>{item.name}</Text>
              <Text style={[styles.deptDesc, { color: c.mutedForeground }]} numberOfLines={1}>{item.description}</Text>
              <View style={[styles.statusBadge, { backgroundColor: item.status === "ACTIVE" ? c.successLight : c.muted }]}>
                <Text style={[styles.statusText, { color: item.status === "ACTIVE" ? c.success : c.mutedForeground }]}>{item.status}</Text>
              </View>
            </View>
            <View style={{ gap: 8 }}>
              <Pressable onPress={() => openEdit(item)} style={[styles.actionBtn, { backgroundColor: c.primaryLight }]}>
                <Feather name="edit-2" size={14} color={c.primary} />
              </Pressable>
              <Pressable onPress={() => handleDelete(item)} style={[styles.actionBtn, { backgroundColor: c.destructiveLight }]}>
                <Feather name="trash-2" size={14} color={c.destructive} />
              </Pressable>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={[styles.empty, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
            <Feather name="grid" size={28} color={c.mutedForeground} />
            <Text style={[styles.emptyText, { color: c.mutedForeground }]}>No departments</Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />

      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: c.card, borderRadius: colors.radius * 2 }]}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={[styles.modalTitle, { color: c.foreground }]}>{editDept ? "Edit Department" : "Add Department"}</Text>
              <View style={{ gap: 14, marginTop: 16 }}>
                <Input label="Name" placeholder="e.g. Cardiology" value={form.name} onChangeText={v => setForm(f => ({ ...f, name: v }))} autoCapitalize="words" />
                <Input label="Description" placeholder="Brief description..." value={form.description} onChangeText={v => setForm(f => ({ ...f, description: v }))} />
              </View>
              <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
                <Button title="Cancel" variant="outline" onPress={() => setShowModal(false)} style={{ flex: 1 }} />
                <Button title={editDept ? "Update" : "Add"} onPress={() => {
                  if (!form.name || !form.description) { Alert.alert("Validation", "All fields required"); return; }
                  saveMutation.mutate(form);
                }} loading={saveMutation.isPending} style={{ flex: 1 }} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  title: { flex: 1, fontSize: 22, fontFamily: "Inter_700Bold" },
  row: { flexDirection: "row", alignItems: "center", padding: 14, borderWidth: 1, gap: 12 },
  rowIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  deptName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  deptDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusBadge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12, marginTop: 4 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  actionBtn: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  empty: { padding: 40, alignItems: "center", gap: 12, borderWidth: 1, marginTop: 20 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalCard: { padding: 24 },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
});
