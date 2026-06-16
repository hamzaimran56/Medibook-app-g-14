import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/ui/Button";
import { useColors } from "@/hooks/useColors";
import { get, post } from "@/services/api";
import type { Appointment, Doctor, Department } from "@/services/types";
import colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getNext14Days() {
  const days = [];
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push(d);
  }
  return days;
}

function formatDateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${ampm}`;
}

export default function DoctorDetailScreen() {
  const c = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const days = getNext14Days();
  const dateKey = selectedDate ? formatDateKey(selectedDate) : null;

  const { data: doctor, isLoading } = useQuery<Doctor>({
    queryKey: ["doctor", id],
    queryFn: () => get(`/doctors/${id}`),
  });

  const { data: slotData, isLoading: slotsLoading } = useQuery<{ slots: string[] }>({
    queryKey: ["availability", id, dateKey],
    queryFn: () => get(`/doctors/${id}/availability?date=${dateKey}`),
    enabled: !!dateKey,
  });

  const mutation = useMutation({
    mutationFn: (body: object) => post<Appointment>("/appointments", body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bookings"] });
      qc.invalidateQueries({ queryKey: ["appointment-stats"] });
      qc.invalidateQueries({ queryKey: ["recent-appointments"] });
      setShowModal(false);
      setSelectedSlot(null);
      setSelectedDate(null);
      Alert.alert("Booked!", "Your appointment has been confirmed.", [
        { text: "View Bookings", onPress: () => router.push("/(patient)/bookings") },
        { text: "OK" },
      ]);
    },
    onError: (e: Error) => {
      Alert.alert("Booking Failed", e.message.includes("already booked") ? "This slot is already taken. Choose another." : "Failed to book appointment. Please try again.");
    },
  });

  const dept = typeof doctor?.departmentId === "object" ? doctor.departmentId as Department : null;

  const handleBook = async () => {
    if (!doctor || !dateKey || !selectedSlot) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowModal(true);
  };

  const confirmBook = () => {
    if (!doctor || !dateKey || !selectedSlot) return;
    mutation.mutate({
      doctorId: doctor._id,
      departmentId: dept?._id ?? doctor.departmentId,
      appointmentDate: dateKey,
      appointmentTime: selectedSlot,
    });
  };

  const topPadding = insets.top + (Platform.OS === "web" ? 67 : 0);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={c.primary} />
      </View>
    );
  }

  if (!doctor) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: c.mutedForeground }}>Doctor not found</Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView style={{ flex: 1, backgroundColor: c.background }} showsVerticalScrollIndicator={false}>
        {/* Back Button */}
        <View style={{ paddingTop: topPadding + 12, paddingHorizontal: 20 }}>
          <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: c.card }]}>
            <Feather name="arrow-left" size={20} color={c.foreground} />
          </Pressable>
        </View>

        {/* Doctor Profile */}
        <View style={[styles.profileCard, { backgroundColor: c.card, borderColor: c.border, marginHorizontal: 20, borderRadius: colors.radius }]}>
          <View style={[styles.avatar, { backgroundColor: c.primaryLight }]}>
            <Feather name="user" size={40} color={c.primary} />
          </View>
          <Text style={[styles.drName, { color: c.foreground }]}>{doctor.name}</Text>
          <Text style={[styles.drDept, { color: c.primary }]}>{dept?.name ?? ""}</Text>
          <Text style={[styles.drQual, { color: c.mutedForeground }]}>{doctor.qualification}</Text>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Feather name="star" size={16} color="#F59E0B" />
              <Text style={[styles.statVal, { color: c.foreground }]}>{doctor.rating.toFixed(1)}</Text>
              <Text style={[styles.statLbl, { color: c.mutedForeground }]}>Rating</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: c.border }]} />
            <View style={styles.statItem}>
              <Feather name="briefcase" size={16} color={c.primary} />
              <Text style={[styles.statVal, { color: c.foreground }]}>{doctor.experience}yr</Text>
              <Text style={[styles.statLbl, { color: c.mutedForeground }]}>Experience</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: c.border }]} />
            <View style={styles.statItem}>
              <Feather name="dollar-sign" size={16} color={c.success} />
              <Text style={[styles.statVal, { color: c.foreground }]}>${doctor.fee}</Text>
              <Text style={[styles.statLbl, { color: c.mutedForeground }]}>Fee</Text>
            </View>
          </View>
        </View>

        {/* Bio */}
        <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
          <Text style={[styles.sectionTitle, { color: c.foreground }]}>About</Text>
          <Text style={[styles.bio, { color: c.mutedForeground }]}>{doctor.bio}</Text>
        </View>

        {/* Date Selection */}
        <View style={{ marginTop: 20 }}>
          <Text style={[styles.sectionTitle, { color: c.foreground, paddingHorizontal: 20 }]}>Select Date</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 10, paddingTop: 10 }}>
            {days.map((day) => {
              const key = formatDateKey(day);
              const active = dateKey === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => { setSelectedDate(day); setSelectedSlot(null); }}
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: active ? c.primary : c.card,
                      borderColor: active ? c.primary : c.border,
                      borderRadius: colors.radius,
                    },
                  ]}
                >
                  <Text style={[styles.dayName, { color: active ? "#fff" : c.mutedForeground }]}>
                    {DAY_NAMES[day.getDay()]}
                  </Text>
                  <Text style={[styles.dayNum, { color: active ? "#fff" : c.foreground }]}>
                    {day.getDate()}
                  </Text>
                  <Text style={[styles.dayMonth, { color: active ? "rgba(255,255,255,0.8)" : c.mutedForeground }]}>
                    {MONTH_NAMES[day.getMonth()]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Time Slots */}
        {selectedDate && (
          <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
            <Text style={[styles.sectionTitle, { color: c.foreground }]}>Available Slots</Text>
            {slotsLoading ? (
              <ActivityIndicator color={c.primary} style={{ marginTop: 16 }} />
            ) : slotData?.slots?.length === 0 ? (
              <View style={[styles.noSlots, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
                <Feather name="clock" size={24} color={c.mutedForeground} />
                <Text style={[styles.noSlotsText, { color: c.mutedForeground }]}>No available slots for this day</Text>
              </View>
            ) : (
              <View style={styles.slotsGrid}>
                {slotData?.slots?.map((slot) => {
                  const active = selectedSlot === slot;
                  return (
                    <Pressable
                      key={slot}
                      onPress={() => { setSelectedSlot(slot); Haptics.selectionAsync(); }}
                      style={[
                        styles.slotChip,
                        {
                          backgroundColor: active ? c.primary : c.card,
                          borderColor: active ? c.primary : c.border,
                          borderRadius: colors.radius - 4,
                        },
                      ]}
                    >
                      <Text style={[styles.slotText, { color: active ? "#fff" : c.foreground }]}>
                        {formatTime(slot)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        )}

        <View style={{ height: insets.bottom + 100 }} />
      </ScrollView>

      {/* Book Button */}
      {selectedSlot && (
        <View style={[
          styles.bookBar,
          {
            backgroundColor: c.background,
            borderTopColor: c.border,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 8,
          },
        ]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.selectedInfo, { color: c.mutedForeground }]}>Selected</Text>
            <Text style={[styles.selectedTime, { color: c.foreground }]}>
              {selectedDate ? `${DAY_NAMES[selectedDate.getDay()]}, ${selectedDate.getDate()} ${MONTH_NAMES[selectedDate.getMonth()]}` : ""} · {formatTime(selectedSlot)}
            </Text>
          </View>
          <Button title="Book Now" onPress={handleBook} style={{ paddingHorizontal: 28 }} />
        </View>
      )}

      {/* Confirmation Modal */}
      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: c.card, borderRadius: colors.radius * 2 }]}>
            <Text style={[styles.modalTitle, { color: c.foreground }]}>Confirm Appointment</Text>
            <View style={[styles.modalDivider, { backgroundColor: c.border }]} />
            <View style={styles.modalRows}>
              <View style={styles.modalRow}>
                <Feather name="user" size={16} color={c.mutedForeground} />
                <Text style={[styles.modalLabel, { color: c.mutedForeground }]}>Doctor</Text>
                <Text style={[styles.modalValue, { color: c.foreground }]}>{doctor.name}</Text>
              </View>
              <View style={styles.modalRow}>
                <Feather name="activity" size={16} color={c.mutedForeground} />
                <Text style={[styles.modalLabel, { color: c.mutedForeground }]}>Department</Text>
                <Text style={[styles.modalValue, { color: c.foreground }]}>{dept?.name}</Text>
              </View>
              <View style={styles.modalRow}>
                <Feather name="calendar" size={16} color={c.mutedForeground} />
                <Text style={[styles.modalLabel, { color: c.mutedForeground }]}>Date</Text>
                <Text style={[styles.modalValue, { color: c.foreground }]}>
                  {selectedDate ? `${selectedDate.getDate()} ${MONTH_NAMES[selectedDate.getMonth()]}` : ""}
                </Text>
              </View>
              <View style={styles.modalRow}>
                <Feather name="clock" size={16} color={c.mutedForeground} />
                <Text style={[styles.modalLabel, { color: c.mutedForeground }]}>Time</Text>
                <Text style={[styles.modalValue, { color: c.foreground }]}>{selectedSlot ? formatTime(selectedSlot) : ""}</Text>
              </View>
              <View style={styles.modalRow}>
                <Feather name="dollar-sign" size={16} color={c.mutedForeground} />
                <Text style={[styles.modalLabel, { color: c.mutedForeground }]}>Fee</Text>
                <Text style={[styles.modalValue, { color: c.success }]}>${doctor.fee}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
              <Button title="Cancel" variant="outline" onPress={() => setShowModal(false)} style={{ flex: 1 }} />
              <Button title="Confirm" onPress={confirmBook} loading={mutation.isPending} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  profileCard: { marginTop: 16, padding: 24, alignItems: "center", borderWidth: 1, gap: 6 },
  avatar: { width: 90, height: 90, borderRadius: 45, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  drName: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center" },
  drDept: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  drQual: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statsRow: { flexDirection: "row", alignItems: "center", marginTop: 12, gap: 24 },
  statItem: { alignItems: "center", gap: 4 },
  statVal: { fontSize: 17, fontFamily: "Inter_700Bold" },
  statLbl: { fontSize: 11, fontFamily: "Inter_400Regular" },
  statDivider: { width: 1, height: 40 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", marginBottom: 8 },
  bio: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  dayChip: { alignItems: "center", paddingVertical: 10, paddingHorizontal: 14, borderWidth: 1, gap: 2, minWidth: 58 },
  dayName: { fontSize: 11, fontFamily: "Inter_500Medium" },
  dayNum: { fontSize: 18, fontFamily: "Inter_700Bold" },
  dayMonth: { fontSize: 10, fontFamily: "Inter_400Regular" },
  noSlots: { padding: 24, alignItems: "center", gap: 10, borderWidth: 1 },
  noSlotsText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  slotsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  slotChip: { paddingVertical: 10, paddingHorizontal: 16, borderWidth: 1 },
  slotText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  bookBar: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, flexDirection: "row", alignItems: "center", gap: 16 },
  selectedInfo: { fontSize: 12, fontFamily: "Inter_400Regular" },
  selectedTime: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalCard: { padding: 24, gap: 16 },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  modalDivider: { height: 1 },
  modalRows: { gap: 14 },
  modalRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  modalLabel: { fontSize: 14, fontFamily: "Inter_400Regular", width: 90 },
  modalValue: { fontSize: 14, fontFamily: "Inter_600SemiBold", flex: 1, textAlign: "right" },
});
