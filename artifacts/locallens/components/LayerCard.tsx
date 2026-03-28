import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Colors } from "@/constants/colors";
import type { ARLayer } from "@/context/LayersContext";

const TYPE_CONFIG = {
  hack: {
    icon: "tool" as const,
    color: Colors.neonGreen,
    label: "HACK",
    gradient: [Colors.neonGreen + "22", Colors.neonGreenDim + "08"] as const,
  },
  urban_legend: {
    icon: "eye" as const,
    color: Colors.eerieViolet,
    label: "LEGEND",
    gradient: [Colors.eerieViolet + "22", Colors.violet + "08"] as const,
  },
  scary: {
    icon: "alert-triangle" as const,
    color: Colors.bloodRed,
    label: "CREEPY",
    gradient: [Colors.bloodRed + "22", Colors.bloodRedLight + "08"] as const,
  },
  user: {
    icon: "user" as const,
    color: Colors.warnAmber,
    label: "MY LAYER",
    gradient: [Colors.warnAmber + "22", Colors.warnAmber + "08"] as const,
  },
};

interface LayerCardProps {
  layer: ARLayer;
  onLike: () => void;
  onPress: () => void;
  style?: object;
}

export function LayerCard({ layer, onLike, onPress, style }: LayerCardProps) {
  const config = TYPE_CONFIG[layer.type] ?? TYPE_CONFIG.user;
  const timeAgo = getTimeAgo(layer.createdAt);

  const handleLike = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onLike();
  };

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={[styles.container, style]}>
      <LinearGradient colors={["#0F0820", "#1A1030"]} style={styles.card}>
        <View style={[styles.accentLine, { backgroundColor: config.color }]} />

        {layer.photoUri ? (
          <Image source={{ uri: layer.photoUri }} style={styles.photo} resizeMode="cover" />
        ) : (
          <LinearGradient colors={config.gradient} style={styles.iconBg}>
            <Feather name={config.icon} size={26} color={config.color} />
          </LinearGradient>
        )}

        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.typePill, { backgroundColor: config.color + "18", borderColor: config.color + "35", borderWidth: 1 }]}>
                <Feather name={config.icon} size={9} color={config.color} />
                <Text style={[styles.typeText, { color: config.color }]}>{config.label}</Text>
              </View>
              {layer.isNew && (
                <View style={styles.newBadge}>
                  <Text style={styles.newBadgeText}>NEW</Text>
                </View>
              )}
            </View>
            <Text style={styles.timeText}>{timeAgo}</Text>
          </View>

          <Text style={styles.title} numberOfLines={2}>{layer.title}</Text>
          <Text style={styles.preview} numberOfLines={2}>{layer.content}</Text>

          {layer.location?.name && (
            <View style={styles.locationRow}>
              <Feather name="map-pin" size={10} color={Colors.textMuted} />
              <Text style={styles.locationText}>{layer.location.name}</Text>
            </View>
          )}

          <View style={styles.footer}>
            <Text style={styles.author}>{layer.author}</Text>
            <TouchableOpacity onPress={handleLike} style={styles.likeBtn} activeOpacity={0.7}>
              <Feather name="heart" size={13} color={Colors.bloodRed} />
              <Text style={styles.likeCount}>{layer.likes}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

function getTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return "just now";
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: Colors.black,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  card: {
    flexDirection: "row",
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    position: "relative",
    overflow: "hidden",
  },
  accentLine: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    opacity: 0.8,
  },
  photo: {
    width: 68,
    height: 68,
    borderRadius: 10,
    marginLeft: 6,
  },
  iconBg: {
    width: 68,
    height: 68,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 6,
  },
  content: {
    flex: 1,
    gap: 3,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  newBadge: {
    backgroundColor: Colors.neonGreen + "20",
    borderWidth: 1,
    borderColor: Colors.neonGreen + "60",
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  newBadgeText: {
    color: Colors.neonGreen,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  typeText: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  timeText: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  title: {
    color: Colors.text,
    fontSize: 13.5,
    fontWeight: "700",
    lineHeight: 19,
    letterSpacing: -0.2,
  },
  preview: {
    color: Colors.textSecondary,
    fontSize: 11.5,
    lineHeight: 17,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  locationText: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  author: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: "500",
  },
  likeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  likeCount: {
    color: Colors.bloodRed,
    fontSize: 11,
    fontWeight: "600",
  },
});
