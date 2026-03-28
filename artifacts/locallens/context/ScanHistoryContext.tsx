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
  deleteScan: (id: string) => Promise<void>;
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
          const parsed = JSON.parse(raw) as ScanRecord[];
          // Filter out any old mock/seed entries that may have been persisted
          const real = parsed.filter(
            (r) =>
              r.id?.startsWith("scan_") &&
              r.analysis?.title &&
              r.analysis?.content &&
              r.analysis?.content.length > 30
          );
          setHistory(real);
          if (real.length !== parsed.length) {
            AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(real));
          }
        } catch {}
      }
    });
  }, []);

  const persist = async (records: ScanRecord[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  };

  const addScan = useCallback(
    async (analysis: SceneAnalysis, photoUri?: string) => {
      setHistory((prev) => {
        const record: ScanRecord = {
          id: `scan_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
          analysis,
          scannedAt: Date.now(),
          photoUri,
        };
        const updated = [record, ...prev].slice(0, MAX_HISTORY);
        persist(updated);
        return updated;
      });
    },
    []
  );

  const deleteScan = useCallback(async (id: string) => {
    setHistory((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      persist(updated);
      return updated;
    });
  }, []);

  const clearHistory = useCallback(async () => {
    setHistory([]);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  return (
    <ScanHistoryContext.Provider value={{ history, addScan, deleteScan, clearHistory }}>
      {children}
    </ScanHistoryContext.Provider>
  );
}

export function useScanHistory() {
  const ctx = useContext(ScanHistoryContext);
  if (!ctx) throw new Error("useScanHistory must be used within ScanHistoryProvider");
  return ctx;
}
