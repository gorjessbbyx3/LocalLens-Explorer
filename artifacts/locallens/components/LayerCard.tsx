import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Colors } from "@/constants/colors";
import type { ARLayer } from "@/context/LayersContext";

const TYPE_CONFIG = {
  fact: { icon: "book-open" as const, color: Colors.teal, label: "Fact", gradient: [Colors.teal + "33", Colors.ocean + "80"] as const },
  legend: { icon: "star" as const, color: Colors.gold, label: "Legend", gradient: [Colors.gold + "33", Colors.sunset + "80"] as const },
  story: { icon: "feather" as const, color: Colors.sunset, label: "Story", gradient: [Colors.sunset + "33", Colors.coral + "80"] as const },
  user: { icon: "user" as const, color: Colors.palm, label: "My Layer", gradient: [Colors.palm + "33", Colors.palmLight + "80"] as const },
};

interface LayerCardProps {
  layer: ARLayer;
  onLike: () => void;
  onPress: () => void;
  style?: object;
}

export function LayerCard({ layer, onLike, onPress, style }: LayerCardProps) {
  const config = TYPE_CONFIG[layer.type];
  const timeAgo = getTimeAgo(layer.createdAt);

  const handleLike = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onLike();
  };

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={[styles.container, style]}>
      <LinearGradient colors={["#111827", "#1F2937"]} style={styles.card}>
        {layer.photoUri ? (
          <Image source={{ uri: layer.photoUri }} style={styles.photo} resizeMode="cover" />
        ) : (
          <LinearGradient colors={config.gradient} style={styles.iconBg}>
            <Feather name={config.icon} size={28} color={config.color} />
          </LinearGradient>
        )}

        <View style={styles.content}>
          <View style={styles.header}>
            <View style={[styles.typePill, { backgroundColor: config.color + "22" }]}>
              <Feather name={config.icon} size={11} color={config.color} />
              <Text style={[styles.typeText, { color: config.color }]}>{config.label}</Text>
            </View>
            <Text style={styles.timeText}>{timeAgo}</Text>
          </View>

          <Text style={styles.title} numberOfLines={2}>{layer.title}</Text>
          <Text style={styles.preview} numberOfLines={2}>{layer.content}</Text>

          {layer.location?.name && (
            <View style={styles.locationRow}>
              <Feather name="map-pin" size={11} color={Colors.textMuted} />
              <Text style={styles.locationText}>{layer.location.name}</Text>
            </View>
          )}

          <View style={styles.footer}>
            <Text style={styles.author}>{layer.author}</Text>
            <TouchableOpacity onPress={handleLike} style={styles.likeBtn} activeOpacity={0.7}>
              <Feather name="heart" size={14} color={Colors.sunset} />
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
    marginBottom: 12,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: Colors.black,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  card: {
    flexDirection: "row",
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
  },
  photo: {
    width: 72,
    height: 72,
    borderRadius: 12,
  },
  iconBg: {
    width: 72,
    height: 72,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  typeText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  timeText: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  title: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
  },
  preview: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  locationText: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  author: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: "500",
  },
  likeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  likeCount: {
    color: Colors.sunset,
    fontSize: 12,
    fontWeight: "600",
  },
});
