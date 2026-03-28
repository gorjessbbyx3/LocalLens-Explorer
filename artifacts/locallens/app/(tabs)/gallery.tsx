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

type FilterType = "all" | "legends" | "facts" | "mine";

const FILTERS: { key: FilterType; label: string; icon: string }[] = [
  { key: "all", label: "All", icon: "globe" },
  { key: "legends", label: "Legends", icon: "star" },
  { key: "facts", label: "Facts", icon: "book-open" },
  { key: "mine", label: "Mine", icon: "user" },
];

export default function GalleryScreen() {
  const insets = useSafeAreaInsets();
  const { communityLayers, myLayers, likeLayer, deleteLayer, layers } = useLayers();
  const [filter, setFilter] = useState<FilterType>("all");
  const [selectedLayer, setSelectedLayer] = useState<ARLayer | null>(null);
  const [showAddLayer, setShowAddLayer] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const filteredLayers = (() => {
    let pool = filter === "mine" ? myLayers : communityLayers;
    if (filter === "legends") pool = pool.filter(l => l.type === "legend");
    if (filter === "facts") pool = pool.filter(l => l.type === "fact");
    return pool.sort((a, b) => b.createdAt - a.createdAt);
  })();

  const handleLike = (id: string) => {
    likeLayer(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <LinearGradient
        colors={[Colors.ocean + "40", Colors.background]}
        style={[styles.headerGradient, { paddingTop: topPad }]}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>Discoveries</Text>
            <Text style={styles.headerSubtitle}>{filteredLayers.length} AR layers in Hawaii</Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setShowAddLayer(true)}
            activeOpacity={0.85}
          >
            <LinearGradient colors={[Colors.sunset, Colors.coral]} style={styles.addBtnGradient}>
              <Feather name="plus" size={20} color={Colors.white} />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={styles.filtersRow}>
          {FILTERS.map(f => (
            <TouchableOpacity
              key={f.key}
              onPress={() => { setFilter(f.key); Haptics.selectionAsync(); }}
              style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
              activeOpacity={0.8}
            >
              <Feather name={f.icon as any} size={13} color={filter === f.key ? Colors.white : Colors.textSecondary} />
              <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>{f.label}</Text>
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
            <Feather name="map" size={40} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No discoveries yet</Text>
            <Text style={styles.emptySubtitle}>
              {filter === "mine"
                ? "Point your camera at something interesting and tap the scan button!"
                : "Be the first to discover hidden legends here."}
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
    color: Colors.white,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  addBtn: {
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: Colors.sunset,
    shadowOpacity: 0.5,
    shadowRadius: 8,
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
    gap: 8,
    paddingBottom: 16,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.ocean,
    borderColor: Colors.teal,
  },
  filterText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  filterTextActive: {
    color: Colors.white,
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
  emptyTitle: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 8,
  },
  emptySubtitle: {
    color: Colors.textMuted,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 22,
  },
});
