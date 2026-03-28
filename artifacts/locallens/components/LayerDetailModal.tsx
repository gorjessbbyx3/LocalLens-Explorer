import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors } from "@/constants/colors";
import type { ARLayer } from "@/context/LayersContext";

interface LayerDetailModalProps {
  layer: ARLayer | null;
  visible: boolean;
  onClose: () => void;
  onLike: () => void;
  onDelete?: () => void;
}

const TYPE_CONFIG = {
  hack: { icon: "tool" as const, color: Colors.neonGreen, label: "OBJECT HACK" },
  urban_legend: { icon: "eye" as const, color: Colors.eerieViolet, label: "URBAN LEGEND" },
  scary: { icon: "alert-triangle" as const, color: Colors.bloodRed, label: "CREEPY REPORT" },
  user: { icon: "user" as const, color: Colors.warnAmber, label: "MY LAYER" },
};

export function LayerDetailModal({ layer, visible, onClose, onLike, onDelete }: LayerDetailModalProps) {
  const insets = useSafeAreaInsets();

  if (!layer) return null;
  const config = TYPE_CONFIG[layer.type];

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Share.share({
        title: layer.title,
        message: `[${config.label}] ${layer.title}\n\n${layer.content}\n\nDetected with LocalLens AR Scanner`,
      });
    } catch {}
  };

  const handleLike = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onLike();
  };

  const handleDelete = () => {
    if (!onDelete) return;
    Alert.alert("Delete Layer", "Remove this layer from your collection?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: onDelete },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { paddingTop: Platform.OS === "web" ? 67 : 0 }]}>
        <LinearGradient colors={[Colors.background, Colors.surface]} style={StyleSheet.absoluteFill} />

        <View style={[styles.header, { paddingTop: Platform.OS === "ios" ? 16 : 16 }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Feather name="chevron-down" size={24} color={Colors.textSecondary} />
          </TouchableOpacity>
          <View style={[styles.typePill, { backgroundColor: config.color + "22" }]}>
            <Feather name={config.icon} size={13} color={config.color} />
            <Text style={[styles.typePillText, { color: config.color }]}>{config.label}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={handleShare} style={styles.headerActionBtn}>
              <Feather name="share-2" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
            {layer.author === "You" && onDelete && (
              <TouchableOpacity onPress={handleDelete} style={styles.headerActionBtn}>
                <Feather name="trash-2" size={20} color={Colors.coral} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <ScrollView
          style={styles.body}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          showsVerticalScrollIndicator={false}
        >
          {layer.photoUri && (
            <Image source={{ uri: layer.photoUri }} style={styles.photo} resizeMode="cover" />
          )}

          <View style={styles.titleSection}>
            <Text style={styles.title}>{layer.title}</Text>
            {layer.location?.name && (
              <View style={styles.locationRow}>
                <Feather name="map-pin" size={13} color={Colors.teal} />
                <Text style={styles.locationText}>{layer.location.name}</Text>
              </View>
            )}
          </View>

          <View style={[styles.glowLine, { backgroundColor: config.color }]} />

          <Text style={styles.content}>{layer.content}</Text>

          {layer.tags.length > 0 && (
            <View style={styles.tagsRow}>
              {layer.tags.map(tag => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Feather name="user" size={13} color={Colors.textMuted} />
              <Text style={styles.metaText}>{layer.author}</Text>
            </View>
            <TouchableOpacity style={styles.likeBtn} onPress={handleLike} activeOpacity={0.8}>
              <Feather name="heart" size={18} color={Colors.sunset} />
              <Text style={styles.likeCount}>{layer.likes}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

import { Platform } from "react-native";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  closeBtn: {
    padding: 4,
  },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  typePillText: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerActions: {
    flexDirection: "row",
    gap: 8,
  },
  headerActionBtn: {
    padding: 6,
  },
  body: {
    flex: 1,
    padding: 20,
  },
  photo: {
    width: "100%",
    height: 220,
    borderRadius: 16,
    marginBottom: 20,
  },
  titleSection: {
    marginBottom: 12,
  },
  title: {
    color: Colors.white,
    fontSize: 26,
    fontWeight: "800",
    lineHeight: 34,
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  locationText: {
    color: Colors.teal,
    fontSize: 13,
    fontWeight: "500",
  },
  glowLine: {
    height: 2,
    borderRadius: 1,
    marginBottom: 16,
    opacity: 0.6,
  },
  content: {
    color: Colors.textSecondary,
    fontSize: 16,
    lineHeight: 28,
    marginBottom: 20,
  },
  tagsRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    marginBottom: 24,
  },
  tag: {
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: "500",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaText: {
    color: Colors.textMuted,
    fontSize: 13,
  },
  likeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  likeCount: {
    color: Colors.sunset,
    fontSize: 14,
    fontWeight: "700",
  },
});
