/**
 * useQuantumMusic
 * Central state hook: coordinates API calls, history, and composition state.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import { compose, fetchBackends, fetchHistory } from "../lib/api";
import type {
  BackendInfo,
  Composition,
  HistoryItem,
  Mood,
} from "../lib/types";

export interface QuantumMusicState {
  // Controls
  mood: Mood;
  setMood: (m: Mood) => void;
  useRealHardware: boolean;
  setUseRealHardware: (v: boolean) => void;
  selectedBackend: string;
  setSelectedBackend: (v: string) => void;

  // Execution
  isComposing: boolean;
  error: string | null;
  runCompose: (seed?: number) => Promise<void>;
  remixCollapse: () => Promise<void>;

  // Data
  composition: Composition | null;
  history: HistoryItem[];
  backends: BackendInfo[];

  // Loading
  loadingBackends: boolean;
}

export function useQuantumMusic(): QuantumMusicState {
  const [mood, setMood] = useState<Mood>("calm");
  const [useRealHardware, setUseRealHardware] = useState(false);
  const [selectedBackend, setSelectedBackend] = useState("");

  const [isComposing, setIsComposing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [composition, setComposition] = useState<Composition | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [backends, setBackends] = useState<BackendInfo[]>([]);
  const [loadingBackends, setLoadingBackends] = useState(false);

  // Load backends and history on mount
  useEffect(() => {
    (async () => {
      setLoadingBackends(true);
      try {
        const [beResult, histResult] = await Promise.allSettled([
          fetchBackends(),
          fetchHistory(20),
        ]);
        if (beResult.status === "fulfilled") {
          setBackends(beResult.value.backends ?? []);
        }
        if (histResult.status === "fulfilled") {
          setHistory(histResult.value.compositions ?? []);
        }
      } finally {
        setLoadingBackends(false);
      }
    })();
  }, []);

  const runCompose = useCallback(
    async (seed?: number) => {
      setIsComposing(true);
      setError(null);
      try {
        const result = await compose({
          mood,
          use_real_hardware: useRealHardware,
          backend_name: selectedBackend || undefined,
          seed,
        });
        setComposition(result);

        // Refresh history
        const histResult = await fetchHistory(20);
        setHistory(histResult.compositions ?? []);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Composition failed");
      } finally {
        setIsComposing(false);
      }
    },
    [mood, useRealHardware, selectedBackend]
  );

  // "Remix Collapse" – re-run same mood with random new seed
  const remixCollapse = useCallback(async () => {
    const randomSeed = Math.floor(Math.random() * 2 ** 31);
    await runCompose(randomSeed);
  }, [runCompose]);

  return {
    mood,
    setMood,
    useRealHardware,
    setUseRealHardware,
    selectedBackend,
    setSelectedBackend,
    isComposing,
    error,
    runCompose,
    remixCollapse,
    composition,
    history,
    backends,
    loadingBackends,
  };
}
