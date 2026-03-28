import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors } from "@/constants/colors";
import { useScanHistory, type ScanRecord } from "@/context/ScanHistoryContext";

const TYPE_CONFIG = {
  hack: { icon: "tool" as const, color: Colors.neonGreen, label: "HACK" },
  urban_legend: { icon: "eye" as const, color: Colors.eerieViolet, label: "LEGEND" },
  scary: { icon: "alert-triangle" as const, color: Colors.bloodRed, label: "CREEPY" },
};

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelectScan?: (record: ScanRecord) => void;
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (days > 0) return `${days}d ago`;
  if (hrs > 0) return `${hrs}h ago`;
  if (mins > 0) return `${mins}m ago`;
  return "just now";
}

export function ScanHistorySheet({ visible, onClose, onSelectScan }: Props) {
  const insets = useSafeAreaInsets();
  const { history, clearHistory } = useScanHistory();

  const handleClear = () => {
    Alert.alert("Clear History", "Remove all past scans?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear All",
        style: "destructive",
        onPress: () => {
          clearHistory();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: ScanRecord }) => {
    const cfg = TYPE_CONFIG[item.analysis.type] ?? TYPE_CONFIG.urban_legend;
    return (
      <TouchableOpacity
        style={styles.scanItem}
        onPress={() => { onSelectScan?.(item); onClose(); }}
        activeOpacity={0.8}
      >
        <View style={[styles.scanItemLeft, { borderColor: cfg.color + "40" }]}>
          <View style={[styles.typeDot, { backgroundColor: cfg.color }]} />
        </View>
        <View style={styles.scanItemBody}>
          <View style={styles.scanItemHeader}>
            <View style={[styles.typePill, { backgroundColor: cfg.color + "15", borderColor: cfg.color + "35" }]}>
              <Feather name={cfg.icon} size={9} color={cfg.color} />
              <Text style={[styles.typePillText, { color: cfg.color }]}>{cfg.label}</Text>
            </View>
            <Text style={styles.timeText}>{timeAgo(item.scannedAt)}</Text>
          </View>
          <Text style={styles.scanTitle} numberOfLines={1}>{item.analysis.title}</Text>
          <Text style={styles.scanPreview} numberOfLines={2}>{item.analysis.content}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { paddingTop: Platform.OS === "web" ? 67 : 0 }]}>
        <LinearGradient
          colors={[Colors.eerieViolet + "20", Colors.background]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
            <Feather name="x" size={21} color={Colors.textSecondary} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Feather name="clock" size={15} color={Colors.eerieViolet} />
            <Text style={styles.headerTitle}>Scan History</Text>
          </View>
          {history.length > 0 ? (
            <TouchableOpacity onPress={handleClear} style={styles.headerBtn}>
              <Feather name="trash-2" size={17} color={Colors.bloodRed} />
            </TouchableOpacity>
          ) : (
            <View style={styles.headerBtn} />
          )}
        </View>

        {history.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Feather name="clock" size={32} color={Colors.eerieViolet} />
            </View>
            <Text style={styles.emptyTitle}>No scans yet</Text>
            <Text style={styles.emptySubtitle}>
              Point your camera at any object and tap the eye button to start detecting.
            </Text>
          </View>
        ) : (
          <FlatList
            data={history}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={[
              styles.list,
              { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 20 },
            ]}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        )}
      </View>
    </Modal>
  );
}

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
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  list: {
    padding: 16,
  },
  scanItem: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  scanItemLeft: {
    width: 4,
    borderRightWidth: 1,
  },
  typeDot: {
    position: "absolute",
    top: "50%",
    left: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: -4,
  },
  scanItemBody: {
    flex: 1,
    padding: 12,
  },
  scanItemHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  typePillText: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  timeText: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  scanTitle: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 3,
    letterSpacing: -0.1,
  },
  scanPreview: {
    color: Colors.textSecondary,
    fontSize: 11.5,
    lineHeight: 17,
  },
  separator: {
    height: 8,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    gap: 12,
  },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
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
  },
  emptySubtitle: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },
});
