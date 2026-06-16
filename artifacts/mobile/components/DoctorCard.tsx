import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import colors from "@/constants/colors";
import { useColors } from "@/hooks/useColors";
import type { Doctor } from "@/services/types";

interface DoctorCardProps {
  doctor: Doctor;
}

export function DoctorCard({ doctor }: DoctorCardProps) {
  const c = useColors();
  const router = useRouter();
  const dept = typeof doctor.departmentId === "object" ? doctor.departmentId.name : "";

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius },
        pressed && { opacity: 0.85 },
      ]}
      onPress={() => router.push(`/(patient)/doctor/${doctor._id}`)}
    >
      <View style={[styles.avatar, { backgroundColor: c.primaryLight }]}>
        {doctor.image ? (
          <Image source={{ uri: doctor.image }} style={styles.avatarImg} />
        ) : (
          <Feather name="user" size={28} color={c.primary} />
        )}
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, { color: c.foreground }]} numberOfLines={1}>
          {doctor.name}
        </Text>
        <Text style={[styles.dept, { color: c.primary }]} numberOfLines={1}>
          {dept}
        </Text>
        <Text style={[styles.qual, { color: c.mutedForeground }]} numberOfLines={1}>
          {doctor.qualification}
        </Text>
        <View style={styles.row}>
          <View style={styles.rating}>
            <Feather name="star" size={12} color="#F59E0B" />
            <Text style={[styles.ratingText, { color: c.foreground }]}>{doctor.rating.toFixed(1)}</Text>
          </View>
          <Text style={[styles.exp, { color: c.mutedForeground }]}>
            {doctor.experience}y exp
          </Text>
          <Text style={[styles.fee, { color: c.success }]}>${doctor.fee}</Text>
        </View>
      </View>
      <Feather name="chevron-right" size={18} color={c.mutedForeground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: { width: "100%", height: "100%" },
  info: { flex: 1, gap: 3 },
  name: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  dept: { fontSize: 13, fontFamily: "Inter_500Medium" },
  qual: { fontSize: 12, fontFamily: "Inter_400Regular" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  rating: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  exp: { fontSize: 12, fontFamily: "Inter_400Regular" },
  fee: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginLeft: "auto" },
});
