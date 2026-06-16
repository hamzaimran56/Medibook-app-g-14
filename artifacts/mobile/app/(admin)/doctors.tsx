import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { DoctorCardSkeleton } from "@/components/ui/SkeletonLoader";
import { useColors } from "@/hooks/useColors";
import { del, get, post, put } from "@/services/api";
import type { Department, Doctor } from "@/services/types";
import colors from "@/constants/colors";

interface DoctorFormData {
  name: string;
  departmentId: string;
  qualification: string;
  experience: string;
  fee: string;
  bio: string;
}

const EMPTY_FORM: DoctorFormData = { name: "", departmentId: "", qualification: "", experience: "", fee: "", bio: "" };

export default function AdminDoctorsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editDoctor, setEditDoctor] = useState<Doctor | null>(null);
  const [form, setForm] = useState<DoctorFormData>(EMPTY_FORM);
  const [search, setSearch] = useState("");

  const { data: doctors = [], isLoading } = useQuery<Doctor[]>({
    queryKey: ["admin-doctors"],
    queryFn: () => get("/doctors?status=ACTIVE"),
  });

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["departments"],
    queryFn: () => get("/departments"),
  });

  const saveMutation = useMutation({
    mutationFn: (data: object) => editDoctor
      ? put(`/doctors/${editDoctor._id}`, data)
      : post("/doctors", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-doctors"] });
      qc.invalidateQueries({ queryKey: ["doctors"] });
      setShowModal(false);
      setEditDoctor(null);
      setForm(EMPTY_FORM);
    },
    onError: (e: Error) => Alert.alert("Error", e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => del(`/doctors/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-doctors"] });
      qc.invalidateQueries({ queryKey: ["doctors"] });
    },
  });

  const openAdd = () => { setEditDoctor(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (doc: Doctor) => {
    setEditDoctor(doc);
    setForm({
      name: doc.name,
      departmentId: typeof doc.departmentId === "object" ? doc.departmentId._id : doc.departmentId as string,
      qualification: doc.qualification,
      experience: String(doc.experience),
      fee: String(doc.fee),
      bio: doc.bio,
    });
    setShowModal(true);
  };

  const handleDelete = (doc: Doctor) => {
    Alert.alert("Delete Doctor", `Remove Dr. ${doc.name}?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteMutation.mutate(doc._id) },
    ]);
  };

  const handleSave = () => {
    if (!form.name || !form.departmentId || !form.qualification || !form.experience || !form.fee || !form.bio) {
      Alert.alert("Validation", "All fields are required"); return;
    }
    saveMutation.mutate({
      name: form.name,
      departmentId: form.departmentId,
      qualification: form.qualification,
      experience: Number(form.experience),
      fee: Number(form.fee),
      bio: form.bio,
    });
  };

  const update = (key: keyof DoctorFormData) => (val: string) => setForm(f => ({ ...f, [key]: val }));

  const filtered = doctors.filter(d => d.name.toLowerCase().includes(search.toLowerCase()));
  const topPadding = insets.top + (Platform.OS === "web" ? 67 : 0);
  const bottomPadding = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={[styles.header, { paddingTop: topPadding + 16, backgroundColor: c.background }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: c.foreground }]}>Doctors</Text>
          <Button title="Add Doctor" size="sm" onPress={openAdd} />
        </View>
        <View style={[styles.searchRow, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius - 2 }]}>
          <Feather name="search" size={18} color={c.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: c.foreground }]}
            placeholder="Search doctors..."
            placeholderTextColor={c.mutedForeground}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      {isLoading ? (
        <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
          {[1, 2, 3].map(k => <DoctorCardSkeleton key={k} />)}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={d => d._id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: bottomPadding + 90, gap: 10 }}
          renderItem={({ item }) => {
            const dept = typeof item.departmentId === "object" ? item.departmentId.name : "";
            return (
              <View style={[styles.docRow, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
                <View style={[styles.docAvatar, { backgroundColor: c.primaryLight }]}>
                  <Feather name="user" size={20} color={c.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.docName, { color: c.foreground }]} numberOfLines={1}>{item.name}</Text>
                  <Text style={[styles.docDept, { color: c.primary }]} numberOfLines={1}>{dept}</Text>
                  <Text style={[styles.docQual, { color: c.mutedForeground }]} numberOfLines={1}>{item.qualification}</Text>
                </View>
                <View style={styles.docActions}>
                  <Pressable onPress={() => openEdit(item)} style={[styles.actionBtn, { backgroundColor: c.primaryLight }]}>
                    <Feather name="edit-2" size={14} color={c.primary} />
                  </Pressable>
                  <Pressable onPress={() => handleDelete(item)} style={[styles.actionBtn, { backgroundColor: c.destructiveLight }]}>
                    <Feather name="trash-2" size={14} color={c.destructive} />
                  </Pressable>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
              <Feather name="users" size={28} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>No doctors found</Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: c.card, borderRadius: colors.radius * 2 }]}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={[styles.modalTitle, { color: c.foreground }]}>
                {editDoctor ? "Edit Doctor" : "Add Doctor"}
              </Text>
              <View style={{ gap: 14, marginTop: 16 }}>
                <Input label="Full Name" placeholder="Dr. Jane Smith" value={form.name} onChangeText={update("name")} autoCapitalize="words" />
                <View style={{ gap: 6 }}>
                  <Text style={[styles.selectLabel, { color: c.foreground }]}>Department</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {departments.map(d => (
                      <Pressable
                        key={d._id}
                        onPress={() => update("departmentId")(d._id)}
                        style={[
                          styles.deptChip,
                          {
                            backgroundColor: form.departmentId === d._id ? c.primary : c.muted,
                            borderRadius: colors.radius - 4,
                          },
                        ]}
                      >
                        <Text style={{ color: form.departmentId === d._id ? "#fff" : c.foreground, fontSize: 13, fontFamily: "Inter_500Medium" }}>
                          {d.name}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
                <Input label="Qualification" placeholder="MD, FACC" value={form.qualification} onChangeText={update("qualification")} />
                <Input label="Experience (years)" placeholder="10" value={form.experience} onChangeText={update("experience")} keyboardType="number-pad" />
                <Input label="Consultation Fee ($)" placeholder="150" value={form.fee} onChangeText={update("fee")} keyboardType="decimal-pad" />
                <View style={{ gap: 6 }}>
                  <Text style={[styles.selectLabel, { color: c.foreground }]}>Biography</Text>
                  <TextInput
                    style={[styles.bioInput, { backgroundColor: c.background, borderColor: c.border, color: c.foreground, borderRadius: colors.radius - 2 }]}
                    placeholder="Brief biography..."
                    placeholderTextColor={c.mutedForeground}
                    value={form.bio}
                    onChangeText={update("bio")}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>
              </View>
              <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
                <Button title="Cancel" variant="outline" onPress={() => { setShowModal(false); setForm(EMPTY_FORM); }} style={{ flex: 1 }} />
                <Button title={editDoctor ? "Update" : "Add"} onPress={handleSave} loading={saveMutation.isPending} style={{ flex: 1 }} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 12, gap: 12 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  searchRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, gap: 10, borderWidth: 1 },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", paddingVertical: 2 },
  docRow: { flexDirection: "row", alignItems: "center", padding: 14, borderWidth: 1, gap: 12 },
  docAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  docName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  docDept: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 2 },
  docQual: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  docActions: { flexDirection: "row", gap: 8 },
  actionBtn: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  empty: { padding: 40, alignItems: "center", gap: 12, borderWidth: 1, marginTop: 20 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalCard: { maxHeight: "90%", padding: 24 },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  selectLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  deptChip: { paddingHorizontal: 14, paddingVertical: 8 },
  bioInput: { borderWidth: 1.5, padding: 14, fontSize: 15, fontFamily: "Inter_400Regular", minHeight: 80 },
});
