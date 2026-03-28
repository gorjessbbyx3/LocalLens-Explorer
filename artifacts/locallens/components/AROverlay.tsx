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
  hack: {
    icon: "tool" as const,
    color: Colors.neonGreen,
    label: "OBJECT HACK",
    glowColor: "rgba(0,255,136,0.3)",
    gradient: ["rgba(0,255,136,0.12)", "rgba(0,208,132,0.06)"] as const,
  },
  urban_legend: {
    icon: "eye" as const,
    color: Colors.eerieViolet,
    label: "URBAN LEGEND",
    glowColor: "rgba(167,139,250,0.3)",
    gradient: ["rgba(167,139,250,0.15)", "rgba(124,58,237,0.06)"] as const,
  },
  scary: {
    icon: "alert-triangle" as const,
    color: Colors.bloodRed,
    label: "CREEPY REPORT",
    glowColor: "rgba(255,59,48,0.3)",
    gradient: ["rgba(255,59,48,0.15)", "rgba(220,38,38,0.06)"] as const,
  },
};

export function AROverlay({ analysis, isAnalyzing, onSave, onDismiss, onShare }: AROverlayProps) {
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(60)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glitchAnim = useRef(new Animated.Value(0)).current;
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const particleAnims = useRef(
    Array.from({ length: 8 }, () => ({
      y: new Animated.Value(0),
      x: new Animated.Value(0),
      opacity: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    if (isAnalyzing) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.2, duration: 500, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 0.95, duration: 500, useNativeDriver: true }),
        ])
      ).start();

      Animated.loop(
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        })
      ).start();

      Animated.loop(
        Animated.sequence([
          Animated.timing(glitchAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
          Animated.timing(glitchAnim, { toValue: 0, duration: 40, useNativeDriver: true }),
          Animated.delay(600),
          Animated.timing(glitchAnim, { toValue: 1, duration: 60, useNativeDriver: true }),
          Animated.timing(glitchAnim, { toValue: 0, duration: 40, useNativeDriver: true }),
          Animated.delay(900),
        ])
      ).start();

      particleAnims.forEach((p, i) => {
        const delay = i * 160;
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.parallel([
              Animated.timing(p.opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
              Animated.timing(p.y, { toValue: -(20 + Math.random() * 60), duration: 900, useNativeDriver: true }),
              Animated.timing(p.x, { toValue: (Math.random() - 0.5) * 80, duration: 900, useNativeDriver: true }),
            ]),
            Animated.timing(p.opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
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
      if (analysis.type === "scary") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setTimeout(() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        }, 350);
      } else if (analysis.type === "hack") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        setTimeout(() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }, 200);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 55, friction: 8, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 60, duration: 300, useNativeDriver: true }),
      ]).start();
    }
  }, [analysis]);

  const config = analysis ? TYPE_CONFIG[analysis.type] : TYPE_CONFIG.urban_legend;

  const scanLineTranslate = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-60, 60],
  });

  const glitchTranslate = glitchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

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
                  backgroundColor:
                    i % 3 === 0 ? Colors.neonGreen :
                    i % 3 === 1 ? Colors.eerieViolet :
                    Colors.bloodRed,
                  width: i % 2 === 0 ? 6 : 3,
                  height: i % 2 === 0 ? 6 : 12,
                  borderRadius: i % 2 === 0 ? 3 : 1.5,
                },
              ]}
            />
          ))}

          <Animated.View style={[styles.scanRingOuter, { transform: [{ scale: pulseAnim }] }]}>
            <View style={styles.scanRingInner} />
            <Animated.View
              style={[
                styles.scanLine,
                { transform: [{ translateY: scanLineTranslate }] },
              ]}
            />
          </Animated.View>

          <Animated.Text
            style={[
              styles.analyzingText,
              { transform: [{ translateX: glitchTranslate }] },
            ]}
          >
            SCANNING FOR ANOMALIES
          </Animated.Text>
          <Text style={styles.analyzingSubtext}>analyzing object signature...</Text>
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
          <View style={[styles.cardGlow, { shadowColor: config.color }]} />
          <LinearGradient
            colors={["rgba(8,0,16,0.98)", "rgba(15,8,32,0.96)"]}
            style={styles.cardGradient}
          >
            <View style={[styles.typeAccentBar, { backgroundColor: config.color }]} />

            <View style={styles.cardHeader}>
              <View style={[styles.typeBadge, { backgroundColor: config.color + "20", borderColor: config.color + "40" }]}>
                <Feather name={config.icon} size={12} color={config.color} />
                <Text style={[styles.typeLabel, { color: config.color }]}>{config.label}</Text>
              </View>
              <View style={styles.headerRight}>
                {analysis.confidence && (
                  <View style={styles.confidenceBadge}>
                    <Text style={styles.confidenceText}>{Math.round(analysis.confidence * 100)}%</Text>
                  </View>
                )}
                <TouchableOpacity onPress={onDismiss} style={styles.dismissButton}>
                  <Feather name="x" size={17} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.analysisTitle}>{analysis.title}</Text>
            <Text style={styles.analysisContent} numberOfLines={5}>
              {analysis.content}
            </Text>

            {analysis.tags.length > 0 && (
              <View style={styles.tagsRow}>
                {analysis.tags.slice(0, 4).map(tag => (
                  <View key={tag} style={[styles.tag, { borderColor: config.color + "30" }]}>
                    <Text style={[styles.tagText, { color: config.color + "CC" }]}>#{tag}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.cardActions}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: config.color + "20", borderColor: config.color + "40", borderWidth: 1 }]}
                onPress={onSave}
                activeOpacity={0.8}
              >
                <Feather name="bookmark" size={15} color={config.color} />
                <Text style={[styles.actionBtnText, { color: config.color }]}>Save Layer</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.shareIconBtn} onPress={onShare} activeOpacity={0.8}>
                <Feather name="share-2" size={17} color={Colors.textSecondary} />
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
  scanRingOuter: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 2,
    borderColor: Colors.neonGreen,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.neonGreen,
    shadowOpacity: 0.9,
    shadowRadius: 24,
    elevation: 12,
    overflow: "hidden",
  },
  scanRingInner: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 1,
    borderColor: Colors.eerieViolet,
    borderStyle: "dashed",
  },
  scanLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: Colors.neonGreen,
    opacity: 0.8,
    shadowColor: Colors.neonGreen,
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  analyzingText: {
    marginTop: 20,
    color: Colors.neonGreen,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 3,
    textShadowColor: Colors.neonGreen,
    textShadowRadius: 12,
  },
  analyzingSubtext: {
    marginTop: 6,
    color: Colors.textMuted,
    fontSize: 11,
    letterSpacing: 1.5,
    fontWeight: "500",
  },
  particle: {
    position: "absolute",
  },
  overlayCard: {
    position: "absolute",
    left: 14,
    right: 14,
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: Colors.black,
    shadowOpacity: 0.7,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 22,
  },
  cardGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 0,
  },
  typeAccentBar: {
    height: 2,
    opacity: 0.8,
    marginBottom: 14,
  },
  cardGradient: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    paddingTop: 0,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  typeLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  confidenceBadge: {
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  confidenceText: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  dismissButton: {
    padding: 3,
  },
  analysisTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 8,
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  analysisContent: {
    color: Colors.textSecondary,
    fontSize: 13.5,
    lineHeight: 21,
    marginBottom: 12,
  },
  tagsRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 14,
    flexWrap: "wrap",
  },
  tag: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: "transparent",
  },
  tagText: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 11,
    borderRadius: 10,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  shareIconBtn: {
    width: 42,
    height: 42,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  glowBar: {
    height: 2,
    opacity: 0.7,
  },
});
