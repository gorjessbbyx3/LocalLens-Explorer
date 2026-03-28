import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface ARLayer {
  id: string;
  title: string;
  content: string;
  type: "fact" | "legend" | "story" | "user";
  location?: {
    latitude: number;
    longitude: number;
    name?: string;
  };
  imageHash?: string;
  photoUri?: string;
  createdAt: number;
  author: string;
  likes: number;
  tags: string[];
  isShared: boolean;
}

interface LayersContextValue {
  layers: ARLayer[];
  addLayer: (layer: Omit<ARLayer, "id" | "createdAt" | "likes">) => Promise<void>;
  updateLayer: (id: string, updates: Partial<ARLayer>) => Promise<void>;
  deleteLayer: (id: string) => Promise<void>;
  likeLayer: (id: string) => Promise<void>;
  myLayers: ARLayer[];
  communityLayers: ARLayer[];
  loading: boolean;
}

const LayersContext = createContext<LayersContextValue | null>(null);

const STORAGE_KEY = "@locallens_layers";

const HAWAII_SEED_LAYERS: ARLayer[] = [
  {
    id: "seed_1",
    title: "The Legend of Maui's Hook",
    content: "According to ancient Hawaiian legend, the demigod Maui used his magic fishhook to pull the Hawaiian Islands up from the ocean floor. He told his brothers to paddle hard and not look back, but they couldn't resist — and the line broke, scattering the islands across the Pacific.",
    type: "legend",
    location: { latitude: 21.3069, longitude: -157.8583, name: "Waikiki Beach" },
    createdAt: Date.now() - 7 * 24 * 60 * 60 * 1000,
    author: "LocalLens",
    likes: 247,
    tags: ["legend", "maui", "mythology"],
    isShared: true,
  },
  {
    id: "seed_2",
    title: "Pele's Sacred Ground",
    content: "The goddess Pele is said to have traveled through each island before settling in Kilauea. When lava flows toward the sea, Hawaiians say Pele is creating new land for her children. The hiss of steam where lava meets ocean is her breath, and the volcanic glass is her hair.",
    type: "legend",
    location: { latitude: 19.4194, longitude: -155.2885, name: "Kilauea Volcano" },
    createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    author: "LocalLens",
    likes: 189,
    tags: ["pele", "volcano", "sacred"],
    isShared: true,
  },
  {
    id: "seed_3",
    title: "The Menehune Master Builders",
    content: "The Menehune, Hawaii's legendary little people, are said to have built the ancient fish ponds of Oahu in a single night. They would form human chains to pass stones from the mountains to the sea. Some say you can still hear their tiny hammers at midnight near ancient stone walls.",
    type: "legend",
    location: { latitude: 21.4389, longitude: -157.7889, name: "Kaneohe Bay" },
    createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    author: "LocalLens",
    likes: 134,
    tags: ["menehune", "ancient", "mystery"],
    isShared: true,
  },
  {
    id: "seed_4",
    title: "Diamond Head's Hidden Story",
    content: "Diamond Head was named by 19th-century British sailors who mistook calcite crystals in the volcanic tuff for diamonds. In Hawaiian, it's called Lē'ahi — the 'tuna's forehead' — as the profile resembles a yellowfin tuna. Ancient Hawaiians used it as a sacred site for ritual fires to guide canoes home.",
    type: "fact",
    location: { latitude: 21.2627, longitude: -157.8056, name: "Diamond Head" },
    createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    author: "LocalLens",
    likes: 312,
    tags: ["history", "diamond-head", "oahu"],
    isShared: true,
  },
  {
    id: "seed_5",
    title: "The Aloha Spirit",
    content: "In Hawaii, 'Aloha' is more than hello or goodbye — it's a way of life encoded in law. The Aloha Spirit Law (HRS §5-7.5) requires all government officials to conduct business with aloha: patience, unity, agreeableness, humility, and kindness. Hawaii is the only US state where a spirit is legally mandated.",
    type: "fact",
    location: { latitude: 21.3069, longitude: -157.8583, name: "Honolulu" },
    createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
    author: "LocalLens",
    likes: 421,
    tags: ["aloha", "culture", "hawaii"],
    isShared: true,
  },
];

export function LayersProvider({ children }: { children: React.ReactNode }) {
  const [layers, setLayers] = useState<ARLayer[]>(HAWAII_SEED_LAYERS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLayers();
  }, []);

  const loadLayers = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const userLayers: ARLayer[] = JSON.parse(stored);
        setLayers([...HAWAII_SEED_LAYERS, ...userLayers]);
      }
    } catch (e) {
    } finally {
      setLoading(false);
    }
  };

  const saveLayers = async (layersToSave: ARLayer[]) => {
    const userLayers = layersToSave.filter(l => !HAWAII_SEED_LAYERS.find(s => s.id === l.id));
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(userLayers));
  };

  const addLayer = useCallback(async (layer: Omit<ARLayer, "id" | "createdAt" | "likes">) => {
    const newLayer: ARLayer = {
      ...layer,
      id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: Date.now(),
      likes: 0,
    };
    const updated = [...layers, newLayer];
    setLayers(updated);
    await saveLayers(updated);
  }, [layers]);

  const updateLayer = useCallback(async (id: string, updates: Partial<ARLayer>) => {
    const updated = layers.map(l => l.id === id ? { ...l, ...updates } : l);
    setLayers(updated);
    await saveLayers(updated);
  }, [layers]);

  const deleteLayer = useCallback(async (id: string) => {
    const updated = layers.filter(l => l.id !== id);
    setLayers(updated);
    await saveLayers(updated);
  }, [layers]);

  const likeLayer = useCallback(async (id: string) => {
    const updated = layers.map(l => l.id === id ? { ...l, likes: l.likes + 1 } : l);
    setLayers(updated);
    await saveLayers(updated);
  }, [layers]);

  const myLayers = layers.filter(l => l.author !== "LocalLens");
  const communityLayers = layers.filter(l => l.isShared);

  return (
    <LayersContext.Provider value={{ layers, addLayer, updateLayer, deleteLayer, likeLayer, myLayers, communityLayers, loading }}>
      {children}
    </LayersContext.Provider>
  );
}

export function useLayers() {
  const ctx = useContext(LayersContext);
  if (!ctx) throw new Error("useLayers must be used within LayersProvider");
  return ctx;
}
