import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors } from "@/constants/colors";
import { useLayers } from "@/context/LayersContext";
import type { ARLayer } from "@/context/LayersContext";

interface AddLayerSheetProps {
  visible: boolean;
  onClose: () => void;
  initialContent?: string;
  initialTitle?: string;
  initialType?: ARLayer["type"];
  capturedPhotoUri?: string | null;
}

const TYPE_OPTIONS: { type: ARLayer["type"]; label: string; icon: string; color: string }[] = [
  { type: "user", label: "My Note", icon: "edit-2", color: Colors.warnAmber },
  { type: "urban_legend", label: "Urban Legend", icon: "eye", color: Colors.eerieViolet },
  { type: "scary", label: "Creepy", icon: "alert-triangle", color: Colors.bloodRed },
  { type: "hack", label: "Object Hack", icon: "tool", color: Colors.neonGreen },
];

export function AddLayerSheet({ visible, onClose, initialContent = "", initialTitle = "", initialType = "user", capturedPhotoUri }: AddLayerSheetProps) {
  const insets = useSafeAreaInsets();
  const { addLayer } = useLayers();
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [type, setType] = useState<ARLayer["type"]>(initialType);
  const [photoUri, setPhotoUri] = useState<string | null>(capturedPhotoUri ?? null);
  const [locationName, setLocationName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  const handlePickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleGetLocation = async () => {
    setIsGettingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission denied", "Location access is needed to anchor your layer.");
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });

      if (!locationName) {
        const [place] = await Location.reverseGeocodeAsync(loc.coords);
        if (place) {
          const name = [place.name, place.district, place.city].filter(Boolean).join(", ");
          setLocationName(name);
        }
      }
    } catch {
    } finally {
      setIsGettingLocation(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert("Missing info", "Please add a title and description for your layer.");
      return;
    }

    setIsSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await addLayer({
        title: title.trim(),
        content: content.trim(),
        type,
        location: location ? { ...location, name: locationName || undefined } : undefined,
        photoUri: photoUri ?? undefined,
        author: "You",
        tags: [],
        isShared: true,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      handleClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setTitle("");
    setContent("");
    setType("user");
    setPhotoUri(null);
    setLocationName("");
    setLocation(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[styles.container, { paddingTop: Platform.OS === "web" ? 67 : 0 }]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} style={styles.headerBtn}>
              <Feather name="x" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Add AR Layer</Text>
            <TouchableOpacity onPress={handleSave} style={styles.saveBtn} disabled={isSaving}>
              {isSaving ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <Text style={styles.saveBtnText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.sectionLabel}>TYPE</Text>
            <View style={styles.typeRow}>
              {TYPE_OPTIONS.map(opt => (
                <TouchableOpacity
                  key={opt.type}
                  onPress={() => { setType(opt.type); Haptics.selectionAsync(); }}
                  style={[styles.typeChip, type === opt.type && { backgroundColor: opt.color, borderColor: opt.color }]}
                  activeOpacity={0.8}
                >
                  <Feather name={opt.icon as any} size={14} color={type === opt.type ? Colors.white : Colors.textSecondary} />
                  <Text style={[styles.typeChipText, type === opt.type && { color: Colors.white }]}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>TITLE</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Give your discovery a title..."
              placeholderTextColor={Colors.textMuted}
              style={styles.titleInput}
              maxLength={80}
            />

            <Text style={styles.sectionLabel}>YOUR STORY</Text>
            <TextInput
              value={content}
              onChangeText={setContent}
              placeholder="Share what you know, saw, or imagined about this place..."
              placeholderTextColor={Colors.textMuted}
              style={styles.contentInput}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              maxLength={600}
            />

            <View style={styles.optionsRow}>
              <TouchableOpacity style={styles.optionBtn} onPress={handlePickPhoto} activeOpacity={0.8}>
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={styles.photoPreview} />
                ) : (
                  <>
                    <Feather name="camera" size={18} color={Colors.textSecondary} />
                    <Text style={styles.optionText}>Add Photo</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity style={[styles.optionBtn, location && styles.optionBtnActive]} onPress={handleGetLocation} activeOpacity={0.8}>
                {isGettingLocation ? (
                  <ActivityIndicator size="small" color={Colors.teal} />
                ) : (
                  <>
                    <Feather name="map-pin" size={18} color={location ? Colors.teal : Colors.textSecondary} />
                    <Text style={[styles.optionText, location && { color: Colors.teal }]} numberOfLines={1}>
                      {location ? (locationName || "Located!") : "Add Location"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
    padding: 4,
  },
  headerTitle: {
    color: Colors.white,
    fontSize: 17,
    fontWeight: "700",
  },
  saveBtn: {
    backgroundColor: Colors.sunset,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 60,
    alignItems: "center",
  },
  saveBtnText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  body: {
    flex: 1,
    padding: 16,
  },
  sectionLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 10,
    marginTop: 16,
  },
  typeRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  typeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceLight,
  },
  typeChipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  titleInput: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    padding: 14,
    color: Colors.white,
    fontSize: 16,
    fontWeight: "600",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  contentInput: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    padding: 14,
    color: Colors.white,
    fontSize: 14,
    lineHeight: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 130,
  },
  optionsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
  },
  optionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  optionBtnActive: {
    borderColor: Colors.teal,
  },
  optionText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "500",
  },
  photoPreview: {
    width: "100%",
    height: 80,
    borderRadius: 8,
    resizeMode: "cover",
  },
});
