import React, { createContext, useCallback, useContext, useState } from "react";

export interface SceneAnalysis {
  title: string;
  content: string;
  type: "hack" | "urban_legend" | "scary";
  confidence: number;
  tags: string[];
}

interface CameraContextValue {
  isAnalyzing: boolean;
  currentAnalysis: SceneAnalysis | null;
  overlayVisible: boolean;
  setIsAnalyzing: (v: boolean) => void;
  setCurrentAnalysis: (a: SceneAnalysis | null) => void;
  setOverlayVisible: (v: boolean) => void;
  capturedPhotoUri: string | null;
  setCapturedPhotoUri: (uri: string | null) => void;
  analyzeScene: (base64Image: string) => Promise<SceneAnalysis | null>;
}

const CameraContext = createContext<CameraContextValue | null>(null);

export function CameraProvider({ children }: { children: React.ReactNode }) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState<SceneAnalysis | null>(null);
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [capturedPhotoUri, setCapturedPhotoUri] = useState<string | null>(null);

  const analyzeScene = useCallback(async (base64Image: string): Promise<SceneAnalysis | null> => {
    setIsAnalyzing(true);
    try {
      const domain = process.env.EXPO_PUBLIC_DOMAIN;
      if (!domain) throw new Error("No domain configured");

      const response = await fetch(`https://${domain}/api/locallens/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64Image }),
      });

      if (!response.ok) throw new Error("Analysis failed");
      const data = await response.json();
      return data as SceneAnalysis;
    } catch (e) {
      return null;
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  return (
    <CameraContext.Provider value={{
      isAnalyzing,
      currentAnalysis,
      overlayVisible,
      setIsAnalyzing,
      setCurrentAnalysis,
      setOverlayVisible,
      capturedPhotoUri,
      setCapturedPhotoUri,
      analyzeScene,
    }}>
      {children}
    </CameraContext.Provider>
  );
}

export function useCameraContext() {
  const ctx = useContext(CameraContext);
  if (!ctx) throw new Error("useCameraContext must be used within CameraProvider");
  return ctx;
}
