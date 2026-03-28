import { Feather } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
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
import { useLayers } from "@/context/LayersContext";
import { useScanHistory } from "@/context/ScanHistoryContext";

export default function CameraScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const { isAnalyzing, currentAnalysis, setCurrentAnalysis, analyzeScene, capturedPhotoUri, setCapturedPhotoUri } = useCameraContext();
  const { addLayer } = useLayers();
  const { addScan, history } = useScanHistory();
  const [showAddLayer, setShowAddLayer] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const pulseRing = useRef(new Animated.Value(1)).current;

  const topPad = Platform.OS === "web" ? 67 : insets.top;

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

  const handleCapture = async () => {
    if (isAnalyzing || isCapturing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setIsCapturing(true);

    Animated.sequence([
      Animated.timing(pulseRing, { toValue: 1.3, duration: 120, useNativeDriver: true }),
      Animated.timing(pulseRing, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();

    try {
      if (Platform.OS === "web") {
        const mockAnalysis = {
          title: "Busby's Death Chair — Verified Reports",
          content: "The chair you're looking at shares a profile with the most documented cursed object in English history. Thomas Busby's stoop chair, preserved in Thirsk Museum, North Yorkshire, has been linked to 63 documented deaths since 1702. The museum now suspends it from the ceiling so visitors cannot sit in it. Reports from pub staff in the 1970s describe an 'unusually high rate of fatal accidents' among anyone who occupied the seat on a dare.",
          type: "urban_legend" as const,
          confidence: 0.88,
          tags: ["chair", "curse", "england", "verified"],
        };
        setCurrentAnalysis(mockAnalysis);
        await addScan(mockAnalysis);
      } else {
        const photo = await cameraRef.current?.takePictureAsync({ base64: true, quality: 0.6 });
        if (photo?.base64) {
          setCapturedPhotoUri(photo.uri);
          const result = await analyzeScene(photo.base64);
          if (result) {
            setCurrentAnalysis(result);
            await addScan(result, photo.uri);
          } else {
            const fallback = {
              title: "Anomaly in the Signal",
              content: "The pattern recognition system flagged something here but couldn't classify it. Some objects exist in a documented grey zone — too strange for standard archives, too consistent to dismiss. Whatever you're pointing at has been noticed before. The record is just... hard to find.",
              type: "urban_legend" as const,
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
  };

  const handleSaveLayer = () => {
    if (!currentAnalysis) return;
    setShowAddLayer(true);
  };

  const handleShareAnalysis = async () => {
    if (!currentAnalysis) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const typeLabel =
        currentAnalysis.type === "urban_legend" ? "Urban Legend" :
        currentAnalysis.type === "scary" ? "Creepy Report" :
        "Object Hack";
      await Share.share({
        title: currentAnalysis.title,
        message: `[${typeLabel}] ${currentAnalysis.title}\n\n${currentAnalysis.content}\n\nDetected by LocalLens — Point at anything. Uncover the truth.`,
      });
    } catch {}
  };

  const handleDismiss = () => {
    setCurrentAnalysis(null);
    setCapturedPhotoUri(null);
  };

  const handleOpenHistory = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowHistory(true);
  };

  return (
    <View style={styles.container}>
      {Platform.OS !== "web" ? (
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
      ) : (
        <LinearGradient
          colors={[Colors.background, Colors.ocean, Colors.surface]}
          style={StyleSheet.absoluteFill}
        />
      )}

      <LinearGradient
        colors={["rgba(8,0,16,0.7)", "transparent", "transparent", "rgba(8,0,16,0.55)"]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={[styles.topBar, { top: topPad + 10 }]} pointerEvents="box-none">
        <View style={styles.logoRow}>
          <View style={[styles.logoDot, { backgroundColor: Colors.eerieViolet }]} />
          <Text style={styles.logoText}>LocalLens</Text>
          <View style={[styles.logoDot, { backgroundColor: Colors.neonGreen }]} />
        </View>
        <View style={styles.tagline}>
          <Feather name="zap" size={10} color={Colors.eerieViolet} />
          <Text style={styles.taglineText}>Point at anything. Uncover the truth.</Text>
        </View>
      </View>

      {/* History badge — top right */}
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

      {!currentAnalysis && !isAnalyzing && (
        <View style={styles.scanGuide} pointerEvents="none">
          <View style={[styles.scanCorner, { borderColor: Colors.neonGreen }]} />
          <View style={[styles.scanCorner, styles.scanCornerTR, { borderColor: Colors.neonGreen }]} />
          <View style={[styles.scanCorner, styles.scanCornerBL, { borderColor: Colors.neonGreen }]} />
          <View style={[styles.scanCorner, styles.scanCornerBR, { borderColor: Colors.neonGreen }]} />
          <Text style={styles.scanHint}>aim at any object</Text>
        </View>
      )}

      <AROverlay
        analysis={currentAnalysis}
        isAnalyzing={isAnalyzing || isCapturing}
        onSave={handleSaveLayer}
        onDismiss={handleDismiss}
        onShare={handleShareAnalysis}
      />

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 16 }]}>
        <TouchableOpacity
          style={styles.sideBtn}
          onPress={() => router.push("/(tabs)/gallery")}
          activeOpacity={0.8}
        >
          <Feather name="layers" size={21} color={Colors.textSecondary} />
        </TouchableOpacity>

        <View style={styles.captureBtnWrapper}>
          <Animated.View style={[styles.captureBtnRingOuter, { transform: [{ scale: pulseRing }] }]} />
          <TouchableOpacity
            style={[styles.captureBtn, (isAnalyzing || isCapturing) && styles.captureBtnDisabled]}
            onPress={handleCapture}
            activeOpacity={0.85}
            disabled={isAnalyzing || isCapturing}
          >
            <LinearGradient
              colors={[Colors.eerieViolet, Colors.violet]}
              style={styles.captureBtnGradient}
            >
              {isCapturing ? (
                <ActivityIndicator color={Colors.white} size="small" />
              ) : (
                <Feather name="eye" size={28} color={Colors.white} />
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.sideBtn}
          onPress={() => setShowAddLayer(true)}
          activeOpacity={0.8}
        >
          <Feather name="plus" size={21} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  permissionContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  permissionIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.eerieViolet + "20",
    borderWidth: 1,
    borderColor: Colors.eerieViolet + "40",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  permissionTitle: {
    color: Colors.text,
    fontSize: 27,
    fontWeight: "800",
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  permissionSubtitle: {
    color: Colors.textSecondary,
    fontSize: 15,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 40,
  },
  permissionBtn: {
    width: "100%",
    borderRadius: 14,
    overflow: "hidden",
  },
  permissionBtnGradient: {
    padding: 17,
    alignItems: "center",
  },
  permissionBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  topBar: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 10,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 5,
  },
  logoDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  logoText: {
    color: Colors.text,
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: 0.5,
    textShadowColor: Colors.eerieViolet,
    textShadowRadius: 10,
  },
  tagline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(8,0,16,0.55)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.eerieViolet + "30",
  },
  taglineText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 0.4,
  },
  historyBtn: {
    position: "absolute",
    right: 16,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(15,8,32,0.75)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    zIndex: 20,
  },
  historyBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.eerieViolet,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  historyBadgeText: {
    color: Colors.white,
    fontSize: 9,
    fontWeight: "800",
  },
  scanGuide: {
    position: "absolute",
    top: "30%",
    left: "15%",
    right: "15%",
    bottom: "35%",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  scanCorner: {
    position: "absolute",
    width: 26,
    height: 26,
    borderTopWidth: 2.5,
    borderLeftWidth: 2.5,
    top: 0,
    left: 0,
    borderRadius: 2,
  },
  scanCornerTR: {
    top: 0,
    right: 0,
    left: undefined,
    borderLeftWidth: 0,
    borderRightWidth: 2.5,
  },
  scanCornerBL: {
    top: undefined,
    bottom: 0,
    left: 0,
    borderTopWidth: 0,
    borderBottomWidth: 2.5,
  },
  scanCornerBR: {
    top: undefined,
    bottom: 0,
    left: undefined,
    right: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 2.5,
    borderRightWidth: 2.5,
  },
  scanHint: {
    color: Colors.neonGreen + "88",
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: "500",
    marginBottom: 4,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 40,
  },
  sideBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(15,8,32,0.7)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  captureBtnWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  captureBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  captureBtnDisabled: {
    opacity: 0.65,
  },
  captureBtnGradient: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.eerieViolet,
    shadowOpacity: 0.9,
    shadowRadius: 20,
    elevation: 14,
  },
  captureBtnRingOuter: {
    position: "absolute",
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 1.5,
    borderColor: Colors.eerieViolet + "50",
  },
});
