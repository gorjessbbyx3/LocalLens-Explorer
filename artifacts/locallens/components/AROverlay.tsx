import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors } from "@/constants/colors";
import type { SceneAnalysis } from "@/context/CameraContext";

const { width } = Dimensions.get("window");

interface AROverlayProps {
  analysis: SceneAnalysis | null;
  isAnalyzing: boolean;
  onSave: () => void;
  onDismiss: () => void;
  onShare: () => void;
}

const TYPE_CONFIG = {
  fact: { icon: "book-open" as const, color: Colors.teal, label: "Fun Fact" },
  legend: { icon: "star" as const, color: Colors.gold, label: "Hawaiian Legend" },
  story: { icon: "feather" as const, color: Colors.sunset, label: "Hidden Story" },
};

export function AROverlay({ analysis, isAnalyzing, onSave, onDismiss, onShare }: AROverlayProps) {
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(60)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const particleAnims = useRef(
    Array.from({ length: 6 }, () => ({
      y: new Animated.Value(0),
      x: new Animated.Value(0),
      opacity: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    if (isAnalyzing) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      ).start();

      particleAnims.forEach((p, i) => {
        const delay = i * 200;
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.parallel([
              Animated.timing(p.opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
              Animated.timing(p.y, { toValue: -(30 + Math.random() * 40), duration: 800, useNativeDriver: true }),
              Animated.timing(p.x, { toValue: (Math.random() - 0.5) * 60, duration: 800, useNativeDriver: true }),
            ]),
            Animated.timing(p.opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
            Animated.parallel([
              Animated.timing(p.y, { toValue: 0, duration: 0, useNativeDriver: true }),
              Animated.timing(p.x, { toValue: 0, duration: 0, useNativeDriver: true }),
            ]),
          ])
        ).start();
      });
    }
  }, [isAnalyzing]);

  useEffect(() => {
    if (analysis) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 60, duration: 300, useNativeDriver: true }),
      ]).start();
    }
  }, [analysis]);

  const config = analysis ? TYPE_CONFIG[analysis.type] : TYPE_CONFIG.fact;

  return (
    <View style={[StyleSheet.absoluteFill, styles.container]} pointerEvents="box-none">
      {isAnalyzing && (
        <View style={styles.analyzingContainer} pointerEvents="none">
          {particleAnims.map((p, i) => (
            <Animated.View
              key={i}
              style={[
                styles.particle,
                {
                  transform: [{ translateY: p.y }, { translateX: p.x }],
                  opacity: p.opacity,
                  backgroundColor: i % 3 === 0 ? Colors.sunset : i % 3 === 1 ? Colors.teal : Colors.gold,
                },
              ]}
            />
          ))}
          <Animated.View style={[styles.scanRing, { transform: [{ scale: pulseAnim }] }]}>
            <View style={styles.scanRingInner} />
          </Animated.View>
          <Text style={styles.analyzingText}>Analyzing scene...</Text>
        </View>
      )}

      {analysis && (
        <Animated.View
          style={[
            styles.overlayCard,
            {
              bottom: insets.bottom + 100,
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <LinearGradient
            colors={["rgba(10,14,26,0.97)", "rgba(17,24,39,0.95)"]}
            style={styles.cardGradient}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.typeBadge, { backgroundColor: config.color + "22" }]}>
                <Feather name={config.icon} size={14} color={config.color} />
                <Text style={[styles.typeLabel, { color: config.color }]}>{config.label}</Text>
              </View>
              <TouchableOpacity onPress={onDismiss} style={styles.dismissButton}>
                <Feather name="x" size={18} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.analysisTitle}>{analysis.title}</Text>
            <Text style={styles.analysisContent} numberOfLines={5}>
              {analysis.content}
            </Text>

            {analysis.tags.length > 0 && (
              <View style={styles.tagsRow}>
                {analysis.tags.slice(0, 3).map(tag => (
                  <View key={tag} style={styles.tag}>
                    <Text style={styles.tagText}>#{tag}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.cardActions}>
              <TouchableOpacity style={[styles.actionBtn, styles.saveBtn]} onPress={onSave} activeOpacity={0.8}>
                <Feather name="bookmark" size={16} color={Colors.white} />
                <Text style={styles.actionBtnText}>Save Layer</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.shareIconBtn} onPress={onShare} activeOpacity={0.8}>
                <Feather name="share-2" size={18} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </LinearGradient>

          <View style={[styles.glowBar, { backgroundColor: config.color }]} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    pointerEvents: "box-none",
  },
  analyzingContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  scanRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: Colors.teal,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.teal,
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 10,
  },
  scanRingInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: Colors.gold,
    borderStyle: "dashed",
  },
  analyzingText: {
    marginTop: 16,
    color: Colors.teal,
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 1,
    textShadowColor: Colors.teal,
    textShadowRadius: 8,
  },
  particle: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  overlayCard: {
    position: "absolute",
    left: 16,
    right: 16,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: Colors.black,
    shadowOpacity: 0.6,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 20,
  },
  cardGradient: {
    padding: 20,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  typeLabel: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  dismissButton: {
    padding: 4,
  },
  analysisTitle: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
    lineHeight: 24,
  },
  analysisContent: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
    flexWrap: "wrap",
  },
  tag: {
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  tagText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: "500",
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  saveBtn: {
    backgroundColor: Colors.sunset,
  },
  actionBtnText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: "600",
  },
  shareIconBtn: {
    width: 44,
    height: 44,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  glowBar: {
    height: 3,
    opacity: 0.6,
  },
});
