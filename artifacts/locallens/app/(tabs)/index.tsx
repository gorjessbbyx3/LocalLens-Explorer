import { Feather } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { Colors } from "@/constants/colors";
import { useCameraContext } from "@/context/CameraContext";
import { useLayers } from "@/context/LayersContext";

export default function CameraScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const { isAnalyzing, currentAnalysis, setCurrentAnalysis, analyzeScene, capturedPhotoUri, setCapturedPhotoUri } = useCameraContext();
  const { addLayer } = useLayers();
  const [showAddLayer, setShowAddLayer] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={Colors.teal} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <LinearGradient colors={[Colors.background, Colors.ocean]} style={StyleSheet.absoluteFill} />
        <View style={[styles.permissionContent, { paddingTop: topPad + 40 }]}>
          <View style={styles.permissionIcon}>
            <Feather name="camera" size={48} color={Colors.teal} />
          </View>
          <Text style={styles.permissionTitle}>Camera Access</Text>
          <Text style={styles.permissionSubtitle}>
            LocalLens needs your camera to analyze scenes and overlay Hawaiian legends, fun facts, and hidden stories.
          </Text>
          <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission} activeOpacity={0.85}>
            <LinearGradient colors={[Colors.sunset, Colors.coral]} style={styles.permissionBtnGradient}>
              <Text style={styles.permissionBtnText}>Enable Camera</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const handleCapture = async () => {
    if (isAnalyzing || isCapturing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsCapturing(true);

    try {
      if (Platform.OS === "web") {
        const mockAnalysis = {
          title: "Waikiki Beach's Hidden Legend",
          content: "According to Hawaiian legend, the rocks along Waikiki Beach were placed by the Menehune — mythical little people who worked only at night. Each stone is said to hold a different mana (spiritual power), and locals still leave offerings at dawn for safe voyages across the Pacific.",
          type: "legend" as const,
          confidence: 0.92,
          tags: ["waikiki", "menehune", "ocean", "legend"],
        };
        setCurrentAnalysis(mockAnalysis);
      } else {
        const photo = await cameraRef.current?.takePictureAsync({ base64: true, quality: 0.6 });
        if (photo?.base64) {
          setCapturedPhotoUri(photo.uri);
          const result = await analyzeScene(photo.base64);
          if (result) {
            setCurrentAnalysis(result);
          } else {
            const fallback = {
              title: "Mystery Spot Detected!",
              content: "The spirits of this place guard their secrets well. But local legends say that wherever you stand in Hawaii, you're standing on sacred ground shaped by the gods Pele, Maui, and Lono over thousands of years.",
              type: "legend" as const,
              confidence: 0.7,
              tags: ["hawaii", "sacred", "mystery"],
            };
            setCurrentAnalysis(fallback);
          }
        }
      }
    } catch {
      Alert.alert("Oops", "Couldn't analyze the scene. Try again!");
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
      await Share.share({
        title: currentAnalysis.title,
        message: `🌺 ${currentAnalysis.title}\n\n${currentAnalysis.content}\n\nDiscovered with LocalLens AR Explorer`,
      });
    } catch {}
  };

  const handleDismiss = () => {
    setCurrentAnalysis(null);
    setCapturedPhotoUri(null);
  };

  return (
    <View style={styles.container}>
      {Platform.OS !== "web" ? (
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
      ) : (
        <LinearGradient
          colors={[Colors.ocean, Colors.background, Colors.surface]}
          style={StyleSheet.absoluteFill}
        />
      )}

      <LinearGradient
        colors={["rgba(0,0,0,0.6)", "transparent", "transparent", "rgba(0,0,0,0.5)"]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={[styles.topBar, { top: topPad + 10 }]} pointerEvents="box-none">
        <View style={styles.logoRow}>
          <View style={styles.logoDot} />
          <Text style={styles.logoText}>LocalLens</Text>
          <View style={[styles.logoDot, { backgroundColor: Colors.gold }]} />
        </View>
        <View style={styles.tagline}>
          <Text style={styles.taglineText}>Scan to discover hidden stories</Text>
        </View>
      </View>

      {!currentAnalysis && !isAnalyzing && (
        <View style={styles.scanGuide} pointerEvents="none">
          <View style={styles.scanCorner} />
          <View style={[styles.scanCorner, styles.scanCornerTR]} />
          <View style={[styles.scanCorner, styles.scanCornerBL]} />
          <View style={[styles.scanCorner, styles.scanCornerBR]} />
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
          <Feather name="grid" size={22} color={Colors.white} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.captureBtn, (isAnalyzing || isCapturing) && styles.captureBtnDisabled]}
          onPress={handleCapture}
          activeOpacity={0.85}
          disabled={isAnalyzing || isCapturing}
        >
          <LinearGradient colors={[Colors.sunset, Colors.coral]} style={styles.captureBtnGradient}>
            {isCapturing ? (
              <ActivityIndicator color={Colors.white} size="small" />
            ) : (
              <Feather name="zap" size={28} color={Colors.white} />
            )}
          </LinearGradient>
          <View style={styles.captureBtnRing} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sideBtn}
          onPress={() => setShowAddLayer(true)}
          activeOpacity={0.8}
        >
          <Feather name="plus" size={22} color={Colors.white} />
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
    backgroundColor: Colors.teal + "22",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  permissionTitle: {
    color: Colors.white,
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 12,
  },
  permissionSubtitle: {
    color: Colors.textSecondary,
    fontSize: 16,
    textAlign: "center",
    lineHeight: 26,
    marginBottom: 40,
  },
  permissionBtn: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
  },
  permissionBtnGradient: {
    padding: 18,
    alignItems: "center",
  },
  permissionBtnText: {
    color: Colors.white,
    fontSize: 17,
    fontWeight: "700",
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
    marginBottom: 4,
  },
  logoDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.teal,
  },
  logoText: {
    color: Colors.white,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 0.5,
    textShadowColor: Colors.black,
    textShadowRadius: 8,
  },
  tagline: {
    backgroundColor: "rgba(0,0,0,0.4)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  taglineText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "500",
    letterSpacing: 0.3,
  },
  scanGuide: {
    position: "absolute",
    top: "30%",
    left: "15%",
    right: "15%",
    bottom: "35%",
  },
  scanCorner: {
    position: "absolute",
    width: 28,
    height: 28,
    borderColor: Colors.teal,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    top: 0,
    left: 0,
    borderRadius: 2,
  },
  scanCornerTR: {
    top: 0,
    right: 0,
    left: undefined,
    borderLeftWidth: 0,
    borderRightWidth: 3,
  },
  scanCornerBL: {
    top: undefined,
    bottom: 0,
    left: 0,
    borderTopWidth: 0,
    borderBottomWidth: 3,
  },
  scanCornerBR: {
    top: undefined,
    bottom: 0,
    left: undefined,
    right: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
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
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  captureBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  captureBtnDisabled: {
    opacity: 0.7,
  },
  captureBtnGradient: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.sunset,
    shadowOpacity: 0.8,
    shadowRadius: 16,
    elevation: 12,
  },
  captureBtnRing: {
    position: "absolute",
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    borderColor: "rgba(255,107,53,0.4)",
  },
});
