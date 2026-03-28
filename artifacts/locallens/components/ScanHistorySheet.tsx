import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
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
  const { history, deleteScan, clearHistory } = useScanHistory();
  const [confirmClear, setConfirmClear] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleClearPress = () => {
    if (history.length === 0) return;
    if (confirmClear) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      clearHistory();
      setConfirmClear(false);
    } else {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3500);
    }
  };

  const handleDeleteItem = (id: string) => {
    if (deletingId === id) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      deleteScan(id);
      setDeletingId(null);
    } else {
      setDeletingId(id);
      setTimeout(() => setDeletingId((curr) => (curr === id ? null : curr)), 3000);
    }
  };

  const handleClose = () => {
    setConfirmClear(false);
    setDeletingId(null);
    onClose();
  };

  const renderItem = ({ item }: { item: ScanRecord }) => {
    const cfg = TYPE_CONFIG[item.analysis.type] ?? TYPE_CONFIG.urban_legend;
    const isDeleting = deletingId === item.id;

    return (
      <TouchableOpacity
        style={[styles.scanItem, isDeleting && styles.scanItemDeleting]}
        onPress={() => {
          if (isDeleting) {
            setDeletingId(null);
            return;
          }
          onSelectScan?.(item);
          handleClose();
        }}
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
        <TouchableOpacity
          style={[styles.deleteItemBtn, isDeleting && styles.deleteItemBtnActive]}
          onPress={() => handleDeleteItem(item.id)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          {isDeleting ? (
            <View style={styles.confirmDeleteInner}>
              <Feather name="check" size={13} color={Colors.bloodRed} />
            </View>
          ) : (
            <Feather name="trash-2" size={14} color={Colors.textMuted} />
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <View style={[styles.container, { paddingTop: Platform.OS === "web" ? 67 : 0 }]}>
        <LinearGradient
          colors={[Colors.eerieViolet + "20", Colors.background]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.headerBtn}>
            <Feather name="x" size={21} color={Colors.textSecondary} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Feather name="clock" size={15} color={Colors.eerieViolet} />
            <Text style={styles.headerTitle}>Scan History</Text>
            {history.length > 0 && (
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{history.length}</Text>
              </View>
            )}
          </View>
          {history.length > 0 ? (
            <TouchableOpacity
              onPress={handleClearPress}
              style={[styles.headerBtn, confirmClear && styles.headerBtnConfirm]}
            >
              {confirmClear ? (
                <Text style={styles.confirmText}>Clear?</Text>
              ) : (
                <Feather name="trash-2" size={17} color={Colors.bloodRed} />
              )}
            </TouchableOpacity>
          ) : (
            <View style={styles.headerBtn} />
          )}
        </View>

        {deletingId && (
          <View style={styles.deleteTip}>
            <Feather name="info" size={11} color={Colors.warnAmber} />
            <Text style={styles.deleteTipText}>Tap ✓ again to confirm delete</Text>
          </View>
        )}

        {confirmClear && (
          <View style={styles.clearBanner}>
            <Text style={styles.clearBannerText}>Tap "Clear?" again to remove all {history.length} scans</Text>
          </View>
        )}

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
  container: { flex: 1, backgroundColor: Colors.background },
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
    width: 48,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  headerBtnConfirm: {
    backgroundColor: Colors.bloodRed + "15",
    borderWidth: 1,
    borderColor: Colors.bloodRed + "40",
  },
  confirmText: { color: Colors.bloodRed, fontSize: 12, fontWeight: "800", letterSpacing: 0.5 },
  headerTitleWrap: { flexDirection: "row", alignItems: "center", gap: 7 },
  headerTitle: { color: Colors.text, fontSize: 17, fontWeight: "700", letterSpacing: -0.2 },
  countBadge: {
    backgroundColor: Colors.eerieViolet + "25",
    borderWidth: 1,
    borderColor: Colors.eerieViolet + "40",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  countBadgeText: { color: Colors.eerieViolet, fontSize: 10, fontWeight: "800" },
  deleteTip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.warnAmber + "10",
    borderBottomWidth: 1,
    borderBottomColor: Colors.warnAmber + "25",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  deleteTipText: { color: Colors.warnAmber + "CC", fontSize: 11 },
  clearBanner: {
    backgroundColor: Colors.bloodRed + "10",
    borderBottomWidth: 1,
    borderBottomColor: Colors.bloodRed + "25",
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  clearBannerText: { color: Colors.bloodRed + "CC", fontSize: 12, fontWeight: "500" },
  list: { padding: 16 },
  scanItem: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "stretch",
  },
  scanItemDeleting: {
    borderColor: Colors.bloodRed + "50",
    backgroundColor: Colors.bloodRed + "08",
  },
  scanItemLeft: { width: 4, borderRightWidth: 1 },
  typeDot: {
    position: "absolute",
    top: "50%",
    left: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: -4,
  },
  scanItemBody: { flex: 1, padding: 12 },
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
  typePillText: { fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  timeText: { color: Colors.textMuted, fontSize: 10 },
  scanTitle: { color: Colors.text, fontSize: 13, fontWeight: "700", marginBottom: 3, letterSpacing: -0.1 },
  scanPreview: { color: Colors.textSecondary, fontSize: 11.5, lineHeight: 17 },
  deleteItemBtn: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
    borderLeftWidth: 1,
    borderLeftColor: Colors.border,
  },
  deleteItemBtnActive: {
    backgroundColor: Colors.bloodRed + "10",
    borderLeftColor: Colors.bloodRed + "30",
  },
  confirmDeleteInner: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.bloodRed + "20",
    borderWidth: 1,
    borderColor: Colors.bloodRed + "60",
    alignItems: "center",
    justifyContent: "center",
  },
  separator: { height: 8 },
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
  emptyTitle: { color: Colors.text, fontSize: 17, fontWeight: "700" },
  emptySubtitle: { color: Colors.textMuted, fontSize: 13, textAlign: "center", lineHeight: 20 },
});
