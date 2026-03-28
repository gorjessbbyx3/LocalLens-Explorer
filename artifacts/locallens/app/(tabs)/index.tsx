import { Feather } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AROverlay } from "@/components/AROverlay";
import { AddLayerSheet } from "@/components/AddLayerSheet";
import { ScanHistorySheet } from "@/components/ScanHistorySheet";
import { Colors } from "@/constants/colors";
import { useCameraContext } from "@/context/CameraContext";
import type { SceneAnalysis } from "@/context/CameraContext";
import { useLayers } from "@/context/LayersContext";
import { useScanHistory } from "@/context/ScanHistoryContext";

// Web builds don't have the native animation module — fall back to JS
const NDV = Platform.OS !== "web";

// ─── Constants ────────────────────────────────────────────────────────────────

/** How long to display a result before auto-dismissing in live mode (ms) */
const AUTO_DISPLAY_MS = 9000;
/** Pause between auto-dismissal and the next capture (ms) */
const AUTO_PAUSE_MS = 1500;
/** Initial delay before the first auto-scan fires (ms) */
const AUTO_INITIAL_DELAY_MS = 800;

/** Mock analyses cycling for web preview */
const WEB_MOCK_ANALYSES: SceneAnalysis[] = [
  {
    title: "Busby's Death Chair — 63 Verified Deaths",
    content: "The chair profile you're pointing at matches the most documented cursed object in English history. Thomas Busby's stoop chair, preserved at Thirsk Museum in North Yorkshire, has been linked to 63 documented deaths since 1702. The museum now suspends it from the ceiling so visitors cannot sit in it. Reports from pub staff in the 1970s describe an 'unusually high rate of fatal accidents' among anyone who occupied the seat on a dare.",
    type: "urban_legend" as const,
    confidence: 0.88,
    tags: ["chair", "curse", "england", "verified"],
  },
  {
    title: "OSHA Silent Zone — The 17% You Never See",
    content: "OSHA inspection reports from 2019 reveal that 17% of commercial buildings in the US have at least one space classified as a 'structural shadow' — areas that haven't been formally inspected in over a decade due to access classification errors in permit filings. These aren't hidden rooms. They're bureaucratic blind spots, filed incorrectly and quietly forgotten.",
    type: "scary" as const,
    confidence: 0.81,
    tags: ["osha", "buildings", "inspection", "hidden"],
  },
  {
    title: "NASA Field Repair Protocol #7",
    content: "Per NASA's ISS maintenance manual (Section 7.4.2), astronauts are trained to use household zip ties in a specific triple-lock configuration to temporarily stabilize fractured structural supports in zero-G environments. The same technique scales to terrestrial emergency repairs. Three standard 4mm zip ties chained and tensioned at 22kg form a temporary field tourniquet rated for arterial pressure.",
    type: "hack" as const,
    confidence: 0.91,
    tags: ["nasa", "hack", "ziptie", "field-repair"],
  },
];
let webMockIdx = 0;
function nextWebMock(): SceneAnalysis {
  const m = WEB_MOCK_ANALYSES[webMockIdx % WEB_MOCK_ANALYSES.length];
  webMockIdx++;
  return m;
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

// ─── Component ────────────────────────────────────────────────────────────────

export default function CameraScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const {
    isAnalyzing,
    currentAnalysis,
    setCurrentAnalysis,
    analyzeScene,
    capturedPhotoUri,
    setCapturedPhotoUri,
  } = useCameraContext();
  const { addLayer } = useLayers();
  const { addScan, history } = useScanHistory();

  const [showAddLayer, setShowAddLayer] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isAutoScan, setIsAutoScan] = useState(false);

  const pulseRing = useRef(new Animated.Value(1)).current;
  const liveDot = useRef(new Animated.Value(1)).current;
  const cornerPulse = useRef(new Animated.Value(1)).current;

  // Ref so the async loop can check the latest value without stale closure
  const isAutoScanRef = useRef(false);
  // Resolves the current auto-dismiss wait when the user manually dismisses
  const autoResumeRef = useRef<(() => void) | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  // ─── Animations ─────────────────────────────────────────────────────────────

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(liveDot, { toValue: 0.25, duration: 600, useNativeDriver: NDV }),
        Animated.timing(liveDot, { toValue: 1, duration: 600, useNativeDriver: NDV }),
      ])
    );
    if (isAutoScan) loop.start();
    else { loop.stop(); liveDot.setValue(1); }
    return () => loop.stop();
  }, [isAutoScan]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cornerPulse, { toValue: 0.4, duration: 800, useNativeDriver: NDV }),
        Animated.timing(cornerPulse, { toValue: 1, duration: 800, useNativeDriver: NDV }),
      ])
    );
    if (isAutoScan) loop.start();
    else { loop.stop(); cornerPulse.setValue(1); }
    return () => loop.stop();
  }, [isAutoScan]);

  // ─── Manual capture ──────────────────────────────────────────────────────────

  const doCapture = useCallback(async () => {
    if (isAnalyzing || isCapturing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setIsCapturing(true);

    Animated.sequence([
      Animated.timing(pulseRing, { toValue: 1.35, duration: 120, useNativeDriver: NDV }),
      Animated.timing(pulseRing, { toValue: 1, duration: 200, useNativeDriver: NDV }),
    ]).start();

    try {
      if (Platform.OS === "web") {
        const mock = nextWebMock();
        setCurrentAnalysis(mock);
        await addScan(mock);
      } else {
        const photo = await cameraRef.current?.takePictureAsync({
          base64: true,
          quality: 0.55,
        });
        if (photo?.base64) {
          setCapturedPhotoUri(photo.uri);
          const result = await analyzeScene(photo.base64);
          if (result) {
            setCurrentAnalysis(result);
            await addScan(result, photo.uri);
          } else {
            const fallback: SceneAnalysis = {
              title: "Anomaly in the Signal",
              content: "The pattern recognition system flagged something here but couldn't classify it. Some objects exist in a documented grey zone — too strange for standard archives, too consistent to dismiss.",
              type: "urban_legend",
              confidence: 0.65,
              tags: ["anomaly", "unclassified", "flagged"],
            };
            setCurrentAnalysis(fallback);
            await addScan(fallback, photo.uri);
          }
        }
      }
    } catch {
      Alert.alert("Scan Failed", "Detection interrupted. Try again.");
    } finally {
      setIsCapturing(false);
    }
  }, [isAnalyzing, isCapturing, analyzeScene]);

  const handleCapture = useCallback(() => {
    if (isAutoScan) {
      // In live mode, manual tap forces an immediate scan
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    doCapture();
  }, [isAutoScan, doCapture]);

  // ─── Auto-scan loop ──────────────────────────────────────────────────────────

  useEffect(() => {
    if (!isAutoScan) return;

    let cancelled = false;
    isAutoScanRef.current = true;

    const loop = async () => {
      await sleep(AUTO_INITIAL_DELAY_MS);

      while (!cancelled) {
        if (Platform.OS === "web") {
          setIsCapturing(true);
          await sleep(1200); // simulate capture delay on web
          setIsCapturing(false);

          const mock = nextWebMock();
          setCurrentAnalysis(mock);
          await addScan(mock);

          // Wait AUTO_DISPLAY_MS for the overlay — can be cut short by manual dismiss
          await new Promise<void>((resolve) => {
            autoResumeRef.current = resolve;
            setTimeout(resolve, AUTO_DISPLAY_MS);
          });
          autoResumeRef.current = null;
          if (cancelled) break;

          setCurrentAnalysis(null);
          await sleep(AUTO_PAUSE_MS);
        } else {
          try {
            setIsCapturing(true);
            const photo = await cameraRef.current?.takePictureAsync({
              base64: true,
              quality: 0.4, // lower quality = faster for live scanning
            });
            setIsCapturing(false);

            if (cancelled) break;

            if (photo?.base64) {
              setCapturedPhotoUri(photo.uri);
              const result = await analyzeScene(photo.base64);

              if (cancelled) break;

              if (result) {
                setCurrentAnalysis(result);
                await addScan(result, photo.uri);
              }

              // Wait for display + auto-dismiss (or manual dismiss)
              await new Promise<void>((resolve) => {
                autoResumeRef.current = resolve;
                setTimeout(resolve, AUTO_DISPLAY_MS);
              });
              autoResumeRef.current = null;
              if (cancelled) break;

              setCurrentAnalysis(null);
              setCapturedPhotoUri(null);
              await sleep(AUTO_PAUSE_MS);
            }
          } catch {
            setIsCapturing(false);
            if (cancelled) break;
            await sleep(3000); // back-off on error
          }
        }
      }
    };

    loop();

    return () => {
      cancelled = true;
      isAutoScanRef.current = false;
      // Resolve any pending wait so the loop exits cleanly
      autoResumeRef.current?.();
      autoResumeRef.current = null;
    };
  }, [isAutoScan]);

  // ─── Toggle live mode ────────────────────────────────────────────────────────

  const toggleAutoScan = useCallback(() => {
    const next = !isAutoScan;
    Haptics.impactAsync(
      next ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light
    );
    if (!next) {
      // Stopping: clear state immediately
      setCurrentAnalysis(null);
      setCapturedPhotoUri(null);
      autoResumeRef.current?.();
    }
    setIsAutoScan(next);
  }, [isAutoScan]);

  // ─── Overlay callbacks ───────────────────────────────────────────────────────

  const handleDismiss = useCallback(() => {
    setCurrentAnalysis(null);
    setCapturedPhotoUri(null);
    // In live mode, skipping display time → resume loop immediately
    autoResumeRef.current?.();
    autoResumeRef.current = null;
  }, []);

  const handleAutoDismiss = useCallback(() => {
    // Fired by the countdown bar completing — let the loop continue naturally
    autoResumeRef.current?.();
    autoResumeRef.current = null;
  }, []);

  const handleSaveLayer = useCallback(() => {
    if (!currentAnalysis) return;
    setShowAddLayer(true);
  }, [currentAnalysis]);

  const handleShareAnalysis = useCallback(async () => {
    if (!currentAnalysis) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const typeLabel =
        currentAnalysis.type === "urban_legend" ? "Urban Legend" :
        currentAnalysis.type === "scary" ? "Creepy Report" : "Object Hack";
      await Share.share({
        title: currentAnalysis.title,
        message: `[${typeLabel}] ${currentAnalysis.title}\n\n${currentAnalysis.content}\n\nDetected by LocalLens — Point at anything. Uncover the truth.`,
      });
    } catch {}
  }, [currentAnalysis]);

  const handleOpenHistory = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowHistory(true);
  }, []);

  // ─── Permission screen ───────────────────────────────────────────────────────
  // On web (Replit preview / browser), iframes can't request camera permissions,
  // so we skip the permission gate entirely and use mock-scan mode.

  const isWeb = Platform.OS === "web";

  if (!isWeb) {
    if (!permission) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.eerieViolet} />
        </View>
      );
    }

    if (!permission.granted) {
      return (
        <View style={styles.permissionContainer}>
          <LinearGradient colors={[Colors.background, Colors.ocean]} style={StyleSheet.absoluteFill} />
          <View style={[styles.permissionContent, { paddingTop: topPad + 40 }]}>
            <View style={styles.permissionIcon}>
              <Feather name="eye" size={44} color={Colors.eerieViolet} />
            </View>
            <Text style={styles.permissionTitle}>Enable Detection</Text>
            <Text style={styles.permissionSubtitle}>
              LocalLens needs your camera to scan objects and surfaces for hidden urban legends, creepy reports, and secret object hacks.
            </Text>
            <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission} activeOpacity={0.85}>
              <LinearGradient colors={[Colors.eerieViolet, Colors.violet]} style={styles.permissionBtnGradient}>
                <Text style={styles.permissionBtnText}>Activate Scanner</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      );
    }
  }

  // ─── Main camera UI ──────────────────────────────────────────────────────────

  const showGuide = !currentAnalysis && !isAnalyzing && !isCapturing;

  return (
    <View style={styles.container}>
      {/* Camera / fallback background */}
      {Platform.OS !== "web" ? (
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
      ) : (
        <LinearGradient
          colors={[Colors.background, Colors.ocean, Colors.surface]}
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* Vignette */}
      <LinearGradient
        colors={["rgba(8,0,16,0.7)", "transparent", "transparent", "rgba(8,0,16,0.55)"]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Live-mode scanning border — animated neon frame */}
      {isAutoScan && (
        <Animated.View
          style={[styles.liveScanBorder, { opacity: cornerPulse, borderColor: Colors.neonGreen + "60" }]}
          pointerEvents="none"
        />
      )}

      {/* Top bar */}
      <View style={[styles.topBar, { top: topPad + 10 }]} pointerEvents="box-none">
        <View style={styles.logoRow}>
          <View style={[styles.logoDot, { backgroundColor: Colors.eerieViolet }]} />
          <Text style={styles.logoText}>LocalLens</Text>
          <View style={[styles.logoDot, { backgroundColor: Colors.neonGreen }]} />
        </View>

        {/* LIVE badge or tagline */}
        {isAutoScan ? (
          <View style={styles.liveBadge}>
            <Animated.View style={[styles.liveDot, { opacity: liveDot }]} />
            <Text style={styles.liveBadgeText}>LIVE SCAN</Text>
          </View>
        ) : (
          <View style={styles.tagline}>
            <Feather name="zap" size={10} color={Colors.eerieViolet} />
            <Text style={styles.taglineText}>Point at anything. Uncover the truth.</Text>
          </View>
        )}
      </View>

      {/* History button — top right */}
      <TouchableOpacity
        style={[styles.historyBtn, { top: topPad + 12 }]}
        onPress={handleOpenHistory}
        activeOpacity={0.8}
      >
        <Feather name="clock" size={17} color={Colors.textSecondary} />
        {history.length > 0 && (
          <View style={styles.historyBadge}>
            <Text style={styles.historyBadgeText}>{history.length > 9 ? "9+" : history.length}</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Viewfinder scan guide */}
      {showGuide && (
        <View style={styles.scanGuide} pointerEvents="none">
          <Animated.View
            style={[
              styles.scanCorner,
              {
                borderColor: isAutoScan ? Colors.neonGreen : Colors.neonGreen,
                opacity: isAutoScan ? cornerPulse : 1,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.scanCorner,
              styles.scanCornerTR,
              {
                borderColor: isAutoScan ? Colors.neonGreen : Colors.neonGreen,
                opacity: isAutoScan ? cornerPulse : 1,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.scanCorner,
              styles.scanCornerBL,
              {
                borderColor: isAutoScan ? Colors.neonGreen : Colors.neonGreen,
                opacity: isAutoScan ? cornerPulse : 1,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.scanCorner,
              styles.scanCornerBR,
              {
                borderColor: isAutoScan ? Colors.neonGreen : Colors.neonGreen,
                opacity: isAutoScan ? cornerPulse : 1,
              },
            ]}
          />
          <Text style={[styles.scanHint, isAutoScan && { color: Colors.neonGreen + "CC" }]}>
            {isAutoScan ? "live scanning active" : "aim at any object"}
          </Text>
        </View>
      )}

      {/* AR overlay */}
      <AROverlay
        analysis={currentAnalysis}
        isAnalyzing={isAnalyzing || isCapturing}
        onSave={handleSaveLayer}
        onDismiss={handleDismiss}
        onShare={handleShareAnalysis}
        autoDismissMs={isAutoScan ? AUTO_DISPLAY_MS : undefined}
        onAutoDismiss={handleAutoDismiss}
      />

      {/* Bottom bar */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 16 },
        ]}
      >
        {/* Gallery */}
        <TouchableOpacity
          style={styles.sideBtn}
          onPress={() => router.push("/(tabs)/gallery")}
          activeOpacity={0.8}
        >
          <Feather name="layers" size={21} color={Colors.textSecondary} />
        </TouchableOpacity>

        {/* Main scan button */}
        <View style={styles.captureBtnWrapper}>
          <Animated.View
            style={[
              styles.captureBtnRingOuter,
              {
                transform: [{ scale: pulseRing }],
                borderColor: isAutoScan
                  ? Colors.neonGreen + "60"
                  : Colors.eerieViolet + "50",
              },
            ]}
          />
          <TouchableOpacity
            style={[
              styles.captureBtn,
              (isAnalyzing || isCapturing) && !isAutoScan && styles.captureBtnDisabled,
            ]}
            onPress={handleCapture}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={
                isAutoScan
                  ? [Colors.neonGreen + "BB", Colors.neonGreen + "88"]
                  : [Colors.eerieViolet, Colors.violet]
              }
              style={styles.captureBtnGradient}
            >
              {isCapturing && !isAutoScan ? (
                <ActivityIndicator color={Colors.white} size="small" />
              ) : isAutoScan ? (
                <Feather name="zap" size={28} color={Colors.background} />
              ) : (
                <Feather name="eye" size={28} color={Colors.white} />
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Live toggle */}
        <TouchableOpacity
          style={[
            styles.sideBtn,
            isAutoScan && styles.sideBtnActive,
          ]}
          onPress={toggleAutoScan}
          activeOpacity={0.8}
        >
          {isAutoScan ? (
            <Feather name="pause" size={21} color={Colors.neonGreen} />
          ) : (
            <Feather name="radio" size={21} color={Colors.textSecondary} />
          )}
        </TouchableOpacity>
      </View>

      {/* Sheets */}
      <AddLayerSheet
        visible={showAddLayer}
        onClose={() => setShowAddLayer(false)}
        initialTitle={currentAnalysis?.title ?? ""}
        initialContent={currentAnalysis?.content ?? ""}
        initialType={currentAnalysis?.type ?? "user"}
        capturedPhotoUri={capturedPhotoUri}
      />

      <ScanHistorySheet
        visible={showHistory}
        onClose={() => setShowHistory(false)}
        onSelectScan={(record) => {
          setCurrentAnalysis(record.analysis);
          if (record.photoUri) setCapturedPhotoUri(record.photoUri);
        }}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.background },
  permissionContainer: { flex: 1, backgroundColor: Colors.background },
  permissionContent: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  permissionIcon: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: Colors.eerieViolet + "20",
    borderWidth: 1, borderColor: Colors.eerieViolet + "40",
    alignItems: "center", justifyContent: "center", marginBottom: 24,
  },
  permissionTitle: { color: Colors.text, fontSize: 27, fontWeight: "800", marginBottom: 12, letterSpacing: -0.3 },
  permissionSubtitle: { color: Colors.textSecondary, fontSize: 15, textAlign: "center", lineHeight: 24, marginBottom: 40 },
  permissionBtn: { width: "100%", borderRadius: 14, overflow: "hidden" },
  permissionBtnGradient: { padding: 17, alignItems: "center" },
  permissionBtnText: { color: Colors.white, fontSize: 16, fontWeight: "700", letterSpacing: 0.5 },

  liveScanBorder: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    borderWidth: 2,
    borderRadius: 0,
  },

  topBar: { position: "absolute", left: 0, right: 0, alignItems: "center", zIndex: 10 },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 5 },
  logoDot: { width: 7, height: 7, borderRadius: 3.5 },
  logoText: {
    color: Colors.text, fontSize: 21, fontWeight: "800", letterSpacing: 0.5,
    textShadowColor: Colors.eerieViolet, textShadowRadius: 10,
  },
  tagline: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(8,0,16,0.55)",
    paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: 8, borderWidth: 1, borderColor: Colors.eerieViolet + "30",
  },
  taglineText: { color: Colors.textSecondary, fontSize: 11, fontWeight: "500", letterSpacing: 0.4 },

  liveBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(0,255,136,0.1)",
    paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 8, borderWidth: 1, borderColor: Colors.neonGreen + "40",
  },
  liveDot: {
    width: 7, height: 7, borderRadius: 3.5,
    backgroundColor: Colors.neonGreen,
    shadowColor: Colors.neonGreen, shadowOpacity: 1, shadowRadius: 6,
  },
  liveBadgeText: {
    color: Colors.neonGreen, fontSize: 11, fontWeight: "800", letterSpacing: 2,
  },

  historyBtn: {
    position: "absolute", right: 16,
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: "rgba(15,8,32,0.75)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: Colors.border, zIndex: 20,
  },
  historyBadge: {
    position: "absolute", top: -3, right: -3,
    minWidth: 16, height: 16, borderRadius: 8,
    backgroundColor: Colors.eerieViolet,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 3,
  },
  historyBadgeText: { color: Colors.white, fontSize: 9, fontWeight: "800" },

  scanGuide: {
    position: "absolute", top: "30%", left: "15%", right: "15%", bottom: "35%",
    alignItems: "center", justifyContent: "flex-end",
  },
  scanCorner: {
    position: "absolute", width: 26, height: 26,
    borderTopWidth: 2.5, borderLeftWidth: 2.5,
    top: 0, left: 0, borderRadius: 2,
    borderColor: Colors.neonGreen,
  },
  scanCornerTR: { top: 0, right: 0, left: undefined, borderLeftWidth: 0, borderRightWidth: 2.5 },
  scanCornerBL: { top: undefined, bottom: 0, left: 0, borderTopWidth: 0, borderBottomWidth: 2.5 },
  scanCornerBR: {
    top: undefined, bottom: 0, left: undefined, right: 0,
    borderTopWidth: 0, borderLeftWidth: 0, borderBottomWidth: 2.5, borderRightWidth: 2.5,
  },
  scanHint: { color: Colors.neonGreen + "88", fontSize: 10, letterSpacing: 2, fontWeight: "500", marginBottom: 4 },

  bottomBar: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-around", paddingHorizontal: 40,
  },
  sideBtn: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: "rgba(15,8,32,0.7)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: Colors.border,
  },
  sideBtnActive: {
    backgroundColor: "rgba(0,255,136,0.1)",
    borderColor: Colors.neonGreen + "60",
  },
  captureBtnWrapper: { alignItems: "center", justifyContent: "center" },
  captureBtn: { alignItems: "center", justifyContent: "center" },
  captureBtnDisabled: { opacity: 0.65 },
  captureBtnGradient: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center",
    shadowColor: Colors.eerieViolet, shadowOpacity: 0.9, shadowRadius: 20, elevation: 14,
  },
  captureBtnRingOuter: {
    position: "absolute",
    width: 88, height: 88, borderRadius: 44,
    borderWidth: 1.5, borderColor: Colors.eerieViolet + "50",
  },
});
