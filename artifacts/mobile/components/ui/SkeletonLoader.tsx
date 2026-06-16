import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: object;
}

export function Skeleton({ width = "100%", height = 16, borderRadius = 8, style }: SkeletonProps) {
  const c = useColors();
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width: width as number,
          height,
          borderRadius,
          backgroundColor: c.muted,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function DoctorCardSkeleton() {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <Skeleton width={70} height={70} borderRadius={35} />
      <View style={styles.cardInfo}>
        <Skeleton width="70%" height={16} />
        <Skeleton width="50%" height={13} style={{ marginTop: 6 }} />
        <Skeleton width="40%" height={13} style={{ marginTop: 4 }} />
        <Skeleton width="60%" height={13} style={{ marginTop: 4 }} />
      </View>
    </View>
  );
}

export function AppointmentCardSkeleton() {
  const c = useColors();
  return (
    <View style={[styles.apptCard, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={styles.apptTop}>
        <Skeleton width={44} height={44} borderRadius={22} />
        <View style={{ flex: 1, gap: 6 }}>
          <Skeleton width="60%" height={15} />
          <Skeleton width="40%" height={13} />
        </View>
        <Skeleton width={70} height={24} borderRadius={12} />
      </View>
      <Skeleton width="80%" height={13} style={{ marginTop: 8 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 14,
    marginBottom: 12,
  },
  cardInfo: { flex: 1, gap: 4 },
  apptCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  apptTop: { flexDirection: "row", alignItems: "center", gap: 12 },
});
