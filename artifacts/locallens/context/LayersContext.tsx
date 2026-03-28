import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface ARLayer {
  id: string;
  title: string;
  content: string;
  type: "hack" | "urban_legend" | "scary" | "user";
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

const STORAGE_KEY = "@locallens_layers_v2";

const SEED_LAYERS: ARLayer[] = [
  {
    id: "seed_1",
    title: "Busby's Death Chair",
    content: "In Thirsk, England, a pub chair once owned by convicted murderer Thomas Busby has been linked to over 60 deaths. Busby was executed in 1702, but before he was taken away, he allegedly cursed the chair: 'Death shall come swiftly to any who dare sit in my seat.' WWII airmen who sat in it were killed on their next missions. In the 1970s alone, a succession of people — a delivery driver, two Royal Air Force pilots, a roofer — all died within hours of sitting down. The pub's owner eventually donated it to the Thirsk Museum, where it now hangs suspended from the ceiling, 5 feet in the air, so no one can sit in it. The museum's policy is strict: no exceptions.",
    type: "urban_legend",
    location: { latitude: 54.2292, longitude: -1.4272, name: "Thirsk, England" },
    createdAt: Date.now() - 6 * 24 * 60 * 60 * 1000,
    author: "LocalLens",
    likes: 847,
    tags: ["chair", "curse", "england", "death"],
    isShared: true,
  },
  {
    id: "seed_2",
    title: "Mirrors Are One-Way Windows",
    content: "Ancient Romans buried mirrors face-down to prevent dead souls from being trapped. Chinese feng shui prohibits mirrors facing beds — the soul leaves the body during sleep and can get confused and lost. But here's the science layer: mirrors technically show a ~1 nanosecond delayed image due to photon travel time. More disturbingly, researchers at the University of Padova discovered that staring at your own reflection for more than 10 minutes in a dimly lit room causes a phenomenon called 'strange face illusion' — you begin seeing monsters, relatives' faces, or your own face disfigured. It's a genuine documented perceptual effect, reproducible in lab conditions. The line between neuroscience and folklore has never been thinner.",
    type: "scary",
    location: undefined,
    createdAt: Date.now() - 4 * 24 * 60 * 60 * 1000,
    author: "LocalLens",
    likes: 1203,
    tags: ["mirror", "illusion", "paranormal", "neuroscience"],
    isShared: true,
  },
  {
    id: "seed_3",
    title: "Zip Tie: 23 Classified Uses",
    content: "Military field manuals document zip ties as one of the most versatile survival tools ever issued. The locking head, when detached, works as a micro-ratchet for electronics repair. Pull the serrated edge against a spark plug gap and it cleans carbon buildup better than a wire brush. NASA engineers use industrial zip ties to secure non-critical satellite components because they're rated for zero-G vibration and weigh almost nothing. In emergency medicine, a chain of 3 standard zip ties creates a usable tourniquet rated for up to 30 minutes. Lock two together in a loop and you have a functional handcuff — which is why TSA has rules about packing large quantities. The humble zip tie was invented in 1958 by Maurus Logan for Boeing aircraft wiring harnesses.",
    type: "hack",
    location: undefined,
    createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
    author: "LocalLens",
    likes: 634,
    tags: ["ziptie", "survival", "engineering", "nasa"],
    isShared: true,
  },
  {
    id: "seed_4",
    title: "The Elevator's Hidden Fail-Safe",
    content: "Every elevator contains an inspection certificate that most people never read. In major cities, audits reveal 1 in 12 elevators operates past its inspection window. But the real story is the electromagnetic brake system: elevator cables don't actually hold the cab up — counterweights do. The cable is purely a trigger mechanism. If a cable snaps fully, safeties activate and the car stops. But partial cable failures — fraying, stretched grooves, worn sheaves — can cause slow, uncontrolled descents over months before anyone notices. The OSHA report on elevator-related fatalities documents that 90% occur during maintenance, not passenger use. The people most at risk from elevators aren't the riders. They're the people who keep them running.",
    type: "scary",
    location: undefined,
    createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    author: "LocalLens",
    likes: 512,
    tags: ["elevator", "engineering", "safety", "osha"],
    isShared: true,
  },
  {
    id: "seed_5",
    title: "The Tully Monster's Missing Kingdom",
    content: "In 1958, Francis Tully found a fossil in Illinois coal mines so strange that scientists couldn't classify it for 60 years. The Tully Monster had a rigid proboscis tipped with a claw, eyes on rigid stalks, and a body that matched nothing in the known tree of life. In 2016, paleontologists at the Field Museum announced it was a vertebrate — specifically a primitive lamprey. The scientific community erupted. In 2019, a Cambridge team published a rebuttal: it cannot be a vertebrate. As of now, the Tully Monster officially belongs to no known phylum of life on Earth. Some cryptozoologists argue this taxonomic impossibility suggests the creature may not be fully extinct — just adapted beyond recognition into something we've already seen but never connected.",
    type: "urban_legend",
    location: { latitude: 41.8827, longitude: -87.6233, name: "Chicago Field Museum" },
    createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    author: "LocalLens",
    likes: 389,
    tags: ["fossil", "mystery", "cryptozoology", "unclassified"],
    isShared: true,
  },
];

export function LayersProvider({ children }: { children: React.ReactNode }) {
  const [layers, setLayers] = useState<ARLayer[]>(SEED_LAYERS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLayers();
  }, []);

  const loadLayers = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const userLayers: ARLayer[] = JSON.parse(stored);
        setLayers([...SEED_LAYERS, ...userLayers]);
      }
    } catch (e) {
    } finally {
      setLoading(false);
    }
  };

  const saveLayers = async (layersToSave: ARLayer[]) => {
    const userLayers = layersToSave.filter(l => !SEED_LAYERS.find(s => s.id === l.id));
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
