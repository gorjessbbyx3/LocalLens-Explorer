import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { SceneAnalysis } from "./CameraContext";

export interface ScanRecord {
  id: string;
  analysis: SceneAnalysis;
  scannedAt: number;
  photoUri?: string;
}

interface ScanHistoryContextValue {
  history: ScanRecord[];
  addScan: (analysis: SceneAnalysis, photoUri?: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const ScanHistoryContext = createContext<ScanHistoryContextValue | null>(null);

const STORAGE_KEY = "@locallens_scan_history_v2";
const MAX_HISTORY = 30;

export function ScanHistoryProvider({ children }: { children: React.ReactNode }) {
  const [history, setHistory] = useState<ScanRecord[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setHistory(JSON.parse(raw));
        } catch {}
      }
    });
  }, []);

  const save = async (records: ScanRecord[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  };

  const addScan = useCallback(async (analysis: SceneAnalysis, photoUri?: string) => {
    const record: ScanRecord = {
      id: `scan_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      analysis,
      scannedAt: Date.now(),
      photoUri,
    };
    const updated = [record, ...history].slice(0, MAX_HISTORY);
    setHistory(updated);
    await save(updated);
  }, [history]);

  const clearHistory = useCallback(async () => {
    setHistory([]);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  return (
    <ScanHistoryContext.Provider value={{ history, addScan, clearHistory }}>
      {children}
    </ScanHistoryContext.Provider>
  );
}

export function useScanHistory() {
  const ctx = useContext(ScanHistoryContext);
  if (!ctx) throw new Error("useScanHistory must be used within ScanHistoryProvider");
  return ctx;
}
