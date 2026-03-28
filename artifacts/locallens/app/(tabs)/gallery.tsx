import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddLayerSheet } from "@/components/AddLayerSheet";
import { LayerCard } from "@/components/LayerCard";
import { LayerDetailModal } from "@/components/LayerDetailModal";
import { Colors } from "@/constants/colors";
import { useLayers, type ARLayer } from "@/context/LayersContext";

type FilterType = "all" | "urban_legend" | "hack" | "scary" | "mine";

const FILTERS: { key: FilterType; label: string; icon: string; color: string }[] = [
  { key: "all", label: "All", icon: "globe", color: Colors.eerieViolet },
  { key: "urban_legend", label: "Legends", icon: "eye", color: Colors.eerieViolet },
  { key: "scary", label: "Creepy", icon: "alert-triangle", color: Colors.bloodRed },
  { key: "hack", label: "Hacks", icon: "tool", color: Colors.neonGreen },
  { key: "mine", label: "Mine", icon: "user", color: Colors.warnAmber },
];

export default function GalleryScreen() {
  const insets = useSafeAreaInsets();
  const { communityLayers, myLayers, likeLayer, deleteLayer } = useLayers();
  const [filter, setFilter] = useState<FilterType>("all");
  const [selectedLayer, setSelectedLayer] = useState<ARLayer | null>(null);
  const [showAddLayer, setShowAddLayer] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const filteredLayers = (() => {
    let pool = filter === "mine" ? myLayers : communityLayers;
    if (filter === "urban_legend") pool = pool.filter(l => l.type === "urban_legend");
    if (filter === "hack") pool = pool.filter(l => l.type === "hack");
    if (filter === "scary") pool = pool.filter(l => l.type === "scary");
    return pool.sort((a, b) => b.createdAt - a.createdAt);
  })();

  const handleLike = (id: string) => {
    likeLayer(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const activeFilter = FILTERS.find(f => f.key === filter) ?? FILTERS[0];

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <LinearGradient
        colors={[Colors.violet + "30", Colors.background]}
        style={[styles.headerGradient, { paddingTop: topPad }]}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>Discoveries</Text>
            <View style={styles.subtitleRow}>
              <View style={styles.liveDot} />
              <Text style={styles.headerSubtitle}>
                {communityLayers.length.toLocaleString()} layers detected worldwide
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setShowAddLayer(true)}
            activeOpacity={0.85}
          >
            <LinearGradient colors={[Colors.eerieViolet, Colors.violet]} style={styles.addBtnGradient}>
              <Feather name="plus" size={20} color={Colors.white} />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={styles.filtersRow}>
          {FILTERS.map(f => (
            <TouchableOpacity
              key={f.key}
              onPress={() => { setFilter(f.key); Haptics.selectionAsync(); }}
              style={[
                styles.filterChip,
                filter === f.key && { backgroundColor: f.color + "20", borderColor: f.color + "50" },
              ]}
              activeOpacity={0.8}
            >
              <Feather
                name={f.icon as any}
                size={12}
                color={filter === f.key ? f.color : Colors.textSecondary}
              />
              <Text style={[styles.filterText, filter === f.key && { color: f.color, fontWeight: "700" }]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </LinearGradient>

      <FlatList
        data={filteredLayers}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <LayerCard
            layer={item}
            onLike={() => handleLike(item.id)}
            onPress={() => setSelectedLayer(item)}
          />
        )}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 100 },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Feather name="eye" size={36} color={Colors.eerieViolet} />
            </View>
            <Text style={styles.emptyTitle}>Nothing detected yet</Text>
            <Text style={styles.emptySubtitle}>
              {filter === "mine"
                ? "Point your camera at any object and tap scan to reveal its hidden layer."
                : "Be the first to uncover what's hidden here."}
            </Text>
          </View>
        }
      />

      <LayerDetailModal
        layer={selectedLayer}
        visible={!!selectedLayer}
        onClose={() => setSelectedLayer(null)}
        onLike={() => selectedLayer && handleLike(selectedLayer.id)}
        onDelete={
          selectedLayer?.author === "You"
            ? () => {
                deleteLayer(selectedLayer!.id);
                setSelectedLayer(null);
              }
            : undefined
        }
      />

      <AddLayerSheet
        visible={showAddLayer}
        onClose={() => setShowAddLayer(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerGradient: {
    paddingHorizontal: 16,
    paddingBottom: 0,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingTop: 16,
    paddingBottom: 16,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.neonGreen,
    shadowColor: Colors.neonGreen,
    shadowOpacity: 1,
    shadowRadius: 4,
  },
  headerSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    letterSpacing: 0.2,
  },
  addBtn: {
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: Colors.eerieViolet,
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  addBtnGradient: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  filtersRow: {
    flexDirection: "row",
    gap: 7,
    paddingBottom: 16,
    flexWrap: "nowrap",
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 0.2,
  },
  list: {
    paddingTop: 12,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.eerieViolet + "18",
    borderWidth: 1,
    borderColor: Colors.eerieViolet + "30",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: "700",
    marginTop: 4,
  },
  emptySubtitle: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },
});
