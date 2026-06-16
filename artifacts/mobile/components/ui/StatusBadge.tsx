import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { AppointmentStatus } from "@/services/types";

const STATUS_CONFIG: Record<AppointmentStatus, { label: string; bg: string; text: string }> = {
  PENDING: { label: "Pending", bg: "#FEF3C7", text: "#92400E" },
  CONFIRMED: { label: "Confirmed", bg: "#DBEAFE", text: "#1E40AF" },
  COMPLETED: { label: "Completed", bg: "#DCFCE7", text: "#166534" },
  CANCELLED: { label: "Cancelled", bg: "#FEE2E2", text: "#991B1B" },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING;
  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.text, { color: config.text }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.2,
  },
});
