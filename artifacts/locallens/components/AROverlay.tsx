import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Circle,
  Ellipse,
  Line,
  Polygon,
  Rect,
  Svg,
} from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors } from "@/constants/colors";
import type { SceneAnalysis } from "@/context/CameraContext";

// Native driver not available in web builds — fall back to JS-based animations
const NDV = Platform.OS !== "web";

const { width } = Dimensions.get("window");

interface AROverlayProps {
  analysis: SceneAnalysis | null;
  isAnalyzing: boolean;
  onSave: () => void;
  onDismiss: () => void;
  onShare: () => void;
  /** If set, the overlay auto-dismisses after this many ms and fires onAutoDismiss */
  autoDismissMs?: number;
  onAutoDismiss?: () => void;
}

const TYPE_CONFIG = {
  hack: {
    color: Colors.neonGreen,
    label: "OBJECT HACK",
    subLabel: "LocalLens Detection",
    gradient: ["rgba(0,255,136,0.12)", "rgba(0,208,132,0.06)"] as const,
  },
  urban_legend: {
    color: Colors.eerieViolet,
    label: "URBAN LEGEND",
    subLabel: "LocalLens Detection",
    gradient: ["rgba(167,139,250,0.15)", "rgba(124,58,237,0.06)"] as const,
  },
  scary: {
    color: Colors.bloodRed,
    label: "CREEPY REPORT",
    subLabel: "LocalLens Detection",
    gradient: ["rgba(255,59,48,0.15)", "rgba(220,38,38,0.06)"] as const,
  },
};

// ─── Illustrated SVG icons ────────────────────────────────────────────────────

function EyeIcon({ color }: { color: string }) {
  const lashAngles = [0, 30, 60, 120, 150, 180, 210, 240, 300, 330];
  return (
    <Svg viewBox="0 0 80 80" width="100%" height="100%">
      <Circle cx="40" cy="40" r="38" stroke={color} strokeWidth="1" strokeOpacity="0.3" />
      <Ellipse cx="40" cy="40" rx="28" ry="16" stroke={color} strokeWidth="1.5" strokeOpacity="0.6" />
      <Circle cx="40" cy="40" r="10" fill={color} fillOpacity="0.3" stroke={color} strokeWidth="1.5" />
      <Circle cx="40" cy="40" r="5" fill={color} />
      {lashAngles.map((a, i) => {
        const rad = (a * Math.PI) / 180;
        return (
          <Line key={i}
            x1={40 + Math.cos(rad) * 20} y1={40 + Math.sin(rad) * 20}
            x2={40 + Math.cos(rad) * 36} y2={40 + Math.sin(rad) * 36}
            stroke={color} strokeWidth="1" strokeOpacity="0.4"
          />
        );
      })}
    </Svg>
  );
}

function TriangleIcon({ color }: { color: string }) {
  const dripX = [28, 35, 42, 49, 56];
  return (
    <Svg viewBox="0 0 80 80" width="100%" height="100%">
      <Polygon points="40,8 74,68 6,68" stroke={color} strokeWidth="2" strokeOpacity="0.5" fill={color} fillOpacity="0.08" />
      <Polygon points="40,18 66,62 14,62" stroke={color} strokeWidth="1" strokeOpacity="0.3" fill="none" />
      {dripX.map((x, i) => (
        <Line key={i} x1={x} y1={68} x2={x + (i % 2 === 0 ? 0 : 2)} y2={72 + i * 2}
          stroke={color} strokeWidth="1.5" strokeOpacity="0.5" />
      ))}
      <Rect x="37" y="30" width="6" height="22" rx="2" fill={color} fillOpacity="0.8" />
      <Circle cx="40" cy="58" r="3" fill={color} fillOpacity="0.8" />
    </Svg>
  );
}

function GearIcon({ color }: { color: string }) {
  const toothAngles = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <Svg viewBox="0 0 80 80" width="100%" height="100%">
      <Circle cx="40" cy="40" r="14" stroke={color} strokeWidth="2" strokeOpacity="0.7" fill={color} fillOpacity="0.08" />
      <Circle cx="40" cy="40" r="6" fill={color} fillOpacity="0.5" />
      {toothAngles.map((a, i) => {
        const rad = (a * Math.PI) / 180;
        return (
          <Line key={i}
            x1={40 + Math.cos(rad) * 14} y1={40 + Math.sin(rad) * 14}
            x2={40 + Math.cos(rad) * 22} y2={40 + Math.sin(rad) * 22}
            stroke={color} strokeWidth="4" strokeLinecap="round" strokeOpacity="0.7"
          />
        );
      })}
      <Line x1="8" y1="40" x2="22" y2="40" stroke={color} strokeWidth="1" strokeOpacity="0.4" />
      <Line x1="58" y1="40" x2="72" y2="40" stroke={color} strokeWidth="1" strokeOpacity="0.4" />
      <Line x1="40" y1="8" x2="40" y2="22" stroke={color} strokeWidth="1" strokeOpacity="0.4" />
      <Line x1="40" y1="58" x2="40" y2="72" stroke={color} strokeWidth="1" strokeOpacity="0.4" />
      <Circle cx="8" cy="40" r="3" fill={color} fillOpacity="0.5" />
      <Circle cx="72" cy="40" r="3" fill={color} fillOpacity="0.5" />
      <Circle cx="40" cy="8" r="3" fill={color} fillOpacity="0.5" />
      <Circle cx="40" cy="72" r="3" fill={color} fillOpacity="0.5" />
    </Svg>
  );
}

function IllustratedIcon({ type, color, size = 28 }: { type: string; color: string; size?: number }) {
  const s = { width: size, height: size };
  if (type === "scary") return <View style={s}><TriangleIcon color={color} /></View>;
  if (type === "hack") return <View style={s}><GearIcon color={color} /></View>;
  return <View style={s}><EyeIcon color={color} /></View>;
}

// ─── Main component ────────────────────────────────────────────────────────────

export function AROverlay({
  analysis,
  isAnalyzing,
  onSave,
  onDismiss,
  onShare,
  autoDismissMs,
  onAutoDismiss,
}: AROverlayProps) {
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(60)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glitchAnim = useRef(new Animated.Value(0)).current;
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const iconPulseAnim = useRef(new Animated.Value(0.6)).current;
  const countdownAnim = useRef(new Animated.Value(1)).current;
  const countdownAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const particleAnims = useRef(
    Array.from({ length: 8 }, () => ({
      y: new Animated.Value(0),
      x: new Animated.Value(0),
      opacity: new Animated.Value(0),
    }))
  ).current;

  // Scanning animation
  useEffect(() => {
    if (!isAnalyzing) return;
    const loops: Animated.CompositeAnimation[] = [];

    loops.push(Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.2, duration: 500, useNativeDriver: NDV }),
        Animated.timing(pulseAnim, { toValue: 0.95, duration: 500, useNativeDriver: NDV }),
      ])
    ));
    loops.push(Animated.loop(
      Animated.timing(scanLineAnim, { toValue: 1, duration: 1400, useNativeDriver: NDV })
    ));
    loops.push(Animated.loop(
      Animated.sequence([
        Animated.timing(glitchAnim, { toValue: 1, duration: 80, useNativeDriver: NDV }),
        Animated.timing(glitchAnim, { toValue: 0, duration: 40, useNativeDriver: NDV }),
        Animated.delay(600),
        Animated.timing(glitchAnim, { toValue: 1, duration: 60, useNativeDriver: NDV }),
        Animated.timing(glitchAnim, { toValue: 0, duration: 40, useNativeDriver: NDV }),
        Animated.delay(900),
      ])
    ));

    particleAnims.forEach((p, i) => {
      loops.push(Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.parallel([
            Animated.timing(p.opacity, { toValue: 1, duration: 250, useNativeDriver: NDV }),
            Animated.timing(p.y, { toValue: -(20 + Math.random() * 60), duration: 900, useNativeDriver: NDV }),
            Animated.timing(p.x, { toValue: (Math.random() - 0.5) * 80, duration: 900, useNativeDriver: NDV }),
          ]),
          Animated.timing(p.opacity, { toValue: 0, duration: 250, useNativeDriver: NDV }),
          Animated.parallel([
            Animated.timing(p.y, { toValue: 0, duration: 0, useNativeDriver: NDV }),
            Animated.timing(p.x, { toValue: 0, duration: 0, useNativeDriver: NDV }),
          ]),
        ])
      ));
    });

    loops.forEach(l => l.start());
    return () => loops.forEach(l => l.stop());
  }, [isAnalyzing]);

  // Icon pulse
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(iconPulseAnim, { toValue: 1, duration: 1500, useNativeDriver: NDV }),
        Animated.timing(iconPulseAnim, { toValue: 0.6, duration: 1500, useNativeDriver: NDV }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  // Card enter/exit animation + haptics
  useEffect(() => {
    if (analysis) {
      if (analysis.type === "scary") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 350);
      } else if (analysis.type === "hack") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium), 200);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: NDV }),
        Animated.spring(slideAnim, { toValue: 0, tension: 55, friction: 8, useNativeDriver: NDV }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: NDV }),
        Animated.timing(slideAnim, { toValue: 60, duration: 300, useNativeDriver: NDV }),
      ]).start();
    }
  }, [analysis]);

  // Auto-dismiss countdown bar
  useEffect(() => {
    if (analysis && autoDismissMs && autoDismissMs > 0) {
      countdownAnim.setValue(1);
      countdownAnimRef.current = Animated.timing(countdownAnim, {
        toValue: 0,
        duration: autoDismissMs,
        useNativeDriver: false, // drives width, can't use native
      });
      countdownAnimRef.current.start(({ finished }) => {
        if (finished) onAutoDismiss?.();
      });
    } else {
      countdownAnimRef.current?.stop();
      countdownAnim.setValue(1);
    }
    return () => countdownAnimRef.current?.stop();
  }, [analysis, autoDismissMs]);

  const config = analysis ? TYPE_CONFIG[analysis.type] : TYPE_CONFIG.urban_legend;

  const scanLineTranslate = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-60, 60],
  });
  const glitchTranslate = glitchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });
  const countdownWidth = countdownAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={[StyleSheet.absoluteFill, styles.container]} pointerEvents="box-none">
      {/* Scanning state */}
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
                    i % 3 === 1 ? Colors.eerieViolet : Colors.bloodRed,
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
              style={[styles.scanLine, { transform: [{ translateY: scanLineTranslate }] }]}
            />
          </Animated.View>
          <Animated.Text
            style={[styles.analyzingText, { transform: [{ translateX: glitchTranslate }] }]}
          >
            SCANNING FOR ANOMALIES
          </Animated.Text>
          <Text style={styles.analyzingSubtext}>analyzing object signature...</Text>
        </View>
      )}

      {/* Analysis card */}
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
          <View
            style={[
              styles.cardBody,
              { borderColor: config.color + "40", shadowColor: config.color },
            ]}
          >
            {/* Auto-dismiss countdown bar at the very top */}
            {autoDismissMs && autoDismissMs > 0 && (
              <View style={styles.countdownTrack}>
                <Animated.View
                  style={[
                    styles.countdownFill,
                    { width: countdownWidth, backgroundColor: config.color },
                  ]}
                />
              </View>
            )}

            {/* Header band */}
            <View
              style={[
                styles.cardHeaderBand,
                { borderBottomColor: config.color + "25", backgroundColor: config.color + "0C" },
              ]}
            >
              <Animated.View
                style={[
                  styles.illustratedIconWrap,
                  { borderColor: config.color + "50", opacity: iconPulseAnim, shadowColor: config.color },
                ]}
              >
                <IllustratedIcon type={analysis.type} color={config.color} size={28} />
              </Animated.View>

              <View style={styles.cardHeaderText}>
                <Text style={[styles.typeLabel, { color: config.color }]}>{config.label}</Text>
                <Text style={[styles.typeSubLabel, { color: config.color + "66" }]}>{config.subLabel}</Text>
              </View>

              <View style={styles.headerRight}>
                {analysis.confidence != null && (
                  <View style={styles.confidenceBadge}>
                    <Text style={styles.confidenceText}>{Math.round(analysis.confidence * 100)}%</Text>
                  </View>
                )}
                <TouchableOpacity onPress={onDismiss} style={styles.dismissButton}>
                  <Feather name="x" size={17} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Content */}
            <View style={styles.cardContent}>
              <Text style={styles.analysisTitle}>{analysis.title}</Text>
              <Text style={styles.analysisContent} numberOfLines={5}>
                {analysis.content}
              </Text>

              {/* Tags with ◆ diamond prefix */}
              {analysis.tags.length > 0 && (
                <View style={styles.tagsRow}>
                  {analysis.tags.slice(0, 4).map((tag) => (
                    <View
                      key={tag}
                      style={[
                        styles.tag,
                        { borderColor: config.color + "35", backgroundColor: config.color + "12" },
                      ]}
                    >
                      <Text style={[styles.tagDiamond, { color: config.color + "88" }]}>◆</Text>
                      <Text style={[styles.tagText, { color: config.color }]}>#{tag}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Actions */}
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={[
                    styles.actionBtn,
                    { backgroundColor: config.color + "20", borderColor: config.color + "50", shadowColor: config.color },
                  ]}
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
            </View>

            {/* Bottom gradient glow bar */}
            <LinearGradient
              colors={["transparent", config.color, "transparent"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.glowBar}
            />
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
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
  particle: { position: "absolute" },
  overlayCard: {
    position: "absolute",
    left: 14,
    right: 14,
  },
  cardBody: {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1.5,
    backgroundColor: "rgba(8,0,16,0.97)",
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 20,
  },
  countdownTrack: {
    height: 3,
    backgroundColor: "rgba(255,255,255,0.06)",
    overflow: "hidden",
  },
  countdownFill: {
    height: "100%",
    opacity: 0.7,
  },
  cardHeaderBand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  illustratedIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    padding: 5,
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  cardHeaderText: { flex: 1 },
  typeLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 2 },
  typeSubLabel: { fontSize: 9, fontWeight: "500", letterSpacing: 0.8, marginTop: 1 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  confidenceBadge: {
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  confidenceText: { color: Colors.textMuted, fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  dismissButton: { padding: 3 },
  cardContent: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16 },
  analysisTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 8,
    lineHeight: 23,
    letterSpacing: -0.3,
  },
  analysisContent: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 21,
    marginBottom: 12,
  },
  tagsRow: { flexDirection: "row", gap: 6, marginBottom: 14, flexWrap: "wrap" },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagDiamond: { fontSize: 7 },
  tagText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.3 },
  cardActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  actionBtnText: { fontSize: 13, fontWeight: "700", letterSpacing: 0.3 },
  shareIconBtn: {
    width: 44,
    height: 44,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  glowBar: { height: 3, opacity: 0.65 },
});
