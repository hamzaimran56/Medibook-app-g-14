import { Feather } from "@expo/vector-icons";
import React from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import colors from "@/constants/colors";
import { useColors } from "@/hooks/useColors";
import type { Appointment, Doctor, Department } from "@/services/types";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface AppointmentCardProps {
  appointment: Appointment;
  onCancel?: (id: string) => void;
}

export function AppointmentCard({ appointment, onCancel }: AppointmentCardProps) {
  const c = useColors();
  const doctor = appointment.doctorId as Doctor;
  const dept = appointment.departmentId as Department;
  const docDept = typeof doctor?.departmentId === "object" ? doctor.departmentId.name : dept?.name;

  const canCancel = ["PENDING", "CONFIRMED"].includes(appointment.status);

  const handleCancel = () => {
    Alert.alert(
      "Cancel Appointment",
      "Are you sure you want to cancel this appointment?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes, Cancel",
          style: "destructive",
          onPress: () => onCancel?.(appointment._id),
        },
      ],
    );
  };

  const formatDate = (d: string) => {
    const dt = new Date(d + "T00:00:00");
    return dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  };

  const formatTime = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    const hh = h % 12 || 12;
    return `${hh}:${String(m).padStart(2, "0")} ${ampm}`;
  };

  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: c.primaryLight }]}>
          <Feather name="user" size={20} color={c.primary} />
        </View>
        <View style={styles.info}>
          <Text style={[styles.doctorName, { color: c.foreground }]} numberOfLines={1}>
            {doctor?.name ?? "Unknown Doctor"}
          </Text>
          <Text style={[styles.dept, { color: c.mutedForeground }]} numberOfLines={1}>
            {docDept ?? ""}
          </Text>
        </View>
        <StatusBadge status={appointment.status} />
      </View>

      <View style={[styles.divider, { backgroundColor: c.border }]} />

      <View style={styles.footer}>
        <View style={styles.detail}>
          <Feather name="calendar" size={13} color={c.mutedForeground} />
          <Text style={[styles.detailText, { color: c.mutedForeground }]}>
            {formatDate(appointment.appointmentDate)}
          </Text>
        </View>
        <View style={styles.detail}>
          <Feather name="clock" size={13} color={c.mutedForeground} />
          <Text style={[styles.detailText, { color: c.mutedForeground }]}>
            {formatTime(appointment.appointmentTime)}
          </Text>
        </View>
        {canCancel && onCancel && (
          <Pressable onPress={handleCancel} style={styles.cancelBtn}>
            <Text style={[styles.cancelText, { color: c.destructive }]}>Cancel</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1 },
  doctorName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  dept: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  divider: { height: 1, marginVertical: 12 },
  footer: { flexDirection: "row", alignItems: "center", gap: 14 },
  detail: { flexDirection: "row", alignItems: "center", gap: 5 },
  detailText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cancelBtn: { marginLeft: "auto" },
  cancelText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
});
