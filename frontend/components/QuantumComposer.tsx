/**
 * QuantumComposer - ENHANCED v2
 * Integrates: MoodSelector (mood + genre), QSynth, VQC compose, new useTonePlayer
 */
"use client";

import React, { useState } from "react";
import CircuitPanel from "./CircuitPanel";
import HistoryPanel from "./HistoryPanel";
import MoodSelector, { SelectionMode } from "./MoodSelector";
import MusicVisualizer from "./MusicVisualizer";
import ProbabilityCloud from "./ProbabilityCloud";
import QSynth from "./QSynth";
import ParticleEffect from "./ParticleEffect";
import { useQuantumMusic } from "../hooks/useQuantumMusic";
import { useTonePlayer } from "../hooks/useTonePlayer";
import { exportMidi } from "../lib/midiExport";
import type { Mood } from "../lib/types";
import { MOOD_CONFIGS } from "../lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type TabId = "cloud" | "circuit" | "history" | "qsynth";

interface QuantumComposerProps {
  onMoodChange?: (m: Mood) => void;
  onPlayStateChange?: (active: boolean) => void;
}

export default function QuantumComposer({
  onMoodChange,
  onPlayStateChange,
}: QuantumComposerProps) {
  const qm = useQuantumMusic();
  const player = useTonePlayer();
  const containerRef = React.useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<TabId>("cloud");
  const [showRealHwInfo, setShowRealHwInfo] = useState(false);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>("mood");
  const [selectedGenre, setSelectedGenre] = useState("lofi");
  const [isVqcComposing, setIsVqcComposing] = useState(false);
  const [vqcComposition, setVqcComposition] = useState<any>(null);
  const [vqcError, setVqcError] = useState<string | null>(null);
  const [collapseStep, setCollapseStep] = useState(0);
  const [triggerParticles, setTriggerParticles] = useState(false);

  const moodCfg = MOOD_CONFIGS[qm.mood];
  const isLoading = qm.isComposing || isVqcComposing;

  // Active composition (mood or vqc)
  const activeComposition = selectionMode === "genre" ? vqcComposition : qm.composition;

  const collapseStates = [
    "Initialising qubits…",
    "Applying Hadamard gates…",
    "Entangling states…",
    "Measuring collapse…",
    "Mapping to harmonics…",
  ];

  // ── Mood compose ────────────────────────────────────────────────────────────
  const handleCompose = async () => {
    setCollapseStep(0);
    const interval = setInterval(
      () => setCollapseStep((s) => Math.min(s + 1, collapseStates.length - 1)),
      700
    );
    await qm.runCompose();
    clearInterval(interval);
  };

  // ── VQC Genre compose ───────────────────────────────────────────────────────
  const handleVqcCompose = async () => {
    setIsVqcComposing(true);
    setVqcError(null);
    setCollapseStep(0);
    const interval = setInterval(
      () => setCollapseStep((s) => Math.min(s + 1, collapseStates.length - 1)),
      700
    );
    try {
      const res = await fetch(`${API_URL}/api/compose/vqc`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ genre: selectedGenre }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "VQC compose failed");
      }
      const data = await res.json();
      setVqcComposition(data);
      setActiveTab("cloud");
    } catch (e: any) {
      setVqcError(e.message);
    }
    clearInterval(interval);
    setIsVqcComposing(false);
  };

  const handleCollapse = () => {
    setTriggerParticles(true);
    setTimeout(() => setTriggerParticles(false), 500);
    
    if (selectionMode === "genre") {
      handleVqcCompose();
    } else {
      handleCompose();
    }
  };

  const handleRemix = async () => {
    player.stop();
    if (selectionMode === "genre") {
      await handleVqcCompose();
    } else {
      setCollapseStep(0);
      await qm.remixCollapse();
    }
  };

  const handlePlay = () => {
    if (activeComposition?.music) {
      player.play(activeComposition.music);
      onPlayStateChange?.(true);
    }
  };

  const handleStop = () => {
    player.stop();
    onPlayStateChange?.(false);
  };

  const handleExportMidi = () => {
    if (activeComposition) exportMidi(activeComposition);
  };

  const tabs: { id: TabId; label: string }[] = [
    { id: "cloud",   label: "Probability Cloud" },
    { id: "circuit", label: "Circuit" },
    { id: "qsynth",  label: "⚛ Q-Synth" },
    { id: "history", label: "History" },
  ];

  const errorMessage = selectionMode === "genre" ? vqcError : qm.error;

  return (
    <div 
      ref={containerRef}
      className="relative z-10 w-full max-w-5xl mx-auto px-4 py-8 space-y-6"
    >
      <ParticleEffect 
        trigger={triggerParticles} 
        mood={qm.mood} 
        containerRef={containerRef} 
      />

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="text-center space-y-2">
        <div className="flex items-center justify-center gap-3">
          <span className="text-3xl">⚛</span>
          <h1
            className="text-4xl sm:text-5xl font-black tracking-tighter"
            style={{
              color: selectionMode === "genre" ? "#d97706" : moodCfg.color,
              fontFamily: "'Orbitron', sans-serif",
              textShadow: selectionMode === "genre"
                ? `0 0 8px #d97706, 0 0 16px #d9770644, 2px 2px 4px rgba(0,0,0,0.8)`
                : `0 0 8px ${moodCfg.color}, 0 0 16px ${moodCfg.color}44, 2px 2px 4px rgba(0,0,0,0.8)`,
              letterSpacing: "0.05em",
            }}
          >
            QUANTUM COMPOSER
          </h1>
        </div>
        <p className="text-xs font-mono tracking-[0.25em] opacity-40 uppercase">
          IBM Qiskit · Tone.js · D3 · Wavefunction Collapse Music Engine
        </p>
      </header>

      {/* ── Mood / Genre selector ───────────────────────────────────────────── */}
      <section className="glassmorphism p-4 rounded-2xl">
        <MoodSelector
          selectedMood={qm.mood}
          selectedGenre={selectedGenre}
          mode={selectionMode}
          onMoodChange={(m: string) => {
            qm.setMood(m as Mood);
            player.stop();
            onMoodChange?.(m as Mood);
          }}
          onGenreChange={setSelectedGenre}
          onModeChange={setSelectionMode}
        />
      </section>

      {/* ── Controls ───────────────────────────────────────────────────────── */}
      <section className="glassmorphism p-4 rounded-2xl space-y-4">

        {/* Real hardware toggle (mood mode only) */}
        {selectionMode === "mood" && (
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">⚛ True Quantum Collapse Mode</span>
                <button
                  onClick={() => setShowRealHwInfo(!showRealHwInfo)}
                  className="text-[10px] opacity-40 hover:opacity-70 transition-opacity"
                >ⓘ</button>
              </div>
              <p className="text-[10px] opacity-40 font-mono">
                Run on IBM Quantum real hardware (requires API key)
              </p>
            </div>
            <button
              onClick={() => qm.setUseRealHardware(!qm.useRealHardware)}
              disabled={isLoading}
              className="relative w-12 h-6 rounded-full transition-all duration-300 focus:outline-none"
              style={{
                background: qm.useRealHardware
                  ? `linear-gradient(90deg, ${moodCfg.color}cc, ${moodCfg.color}88)`
                  : "rgba(255,255,255,0.1)",
              }}
              aria-checked={qm.useRealHardware}
              role="switch"
            >
              <span
                className="absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all duration-300"
                style={{ left: qm.useRealHardware ? "calc(100% - 20px)" : "4px" }}
              />
            </button>
          </div>
        )}

        {/* VQC mode badge */}
        {selectionMode === "genre" && (
          <div className="flex items-center gap-2 text-xs text-amber-400/70 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
            <span>🤖</span>
            <span>VQC Mode: Parameterized quantum circuit tuned for <strong className="text-amber-300">{selectedGenre.replace("_", " ").toUpperCase()}</strong> style</span>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3">
          {/* Collapse */}
          <button
            onClick={handleCollapse}
            disabled={isLoading}
            className="flex-1 min-w-36 relative overflow-hidden rounded-xl py-3 px-6
                       font-bold text-sm tracking-wider uppercase transition-all duration-300
                       disabled:opacity-50 disabled:cursor-not-allowed
                       hover:scale-[1.02] active:scale-[0.98]"
            style={{
              background: isLoading
                ? "rgba(0,0,0,0.4)"
                : selectionMode === "genre"
                  ? "linear-gradient(135deg, #d97706dd, #92400e88)"
                  : `linear-gradient(135deg, ${moodCfg.color}dd, ${moodCfg.color}88)`,
              boxShadow: isLoading ? "none" : selectionMode === "genre"
                ? "0 0 24px rgba(217,119,6,0.4)"
                : `0 0 24px ${moodCfg.glow}`,
            }}
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {collapseStates[collapseStep]}
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                {selectionMode === "genre" ? "🤖 Generate Genre Music" : "◈ Collapse Wavefunction"}
              </span>
            )}
          </button>

          {/* Remix */}
          {activeComposition && (
            <button
              onClick={handleRemix}
              disabled={isLoading}
              className="rounded-xl py-3 px-5 text-sm font-bold uppercase tracking-wider
                         transition-all duration-200 hover:bg-white/10 active:scale-95
                         disabled:opacity-40"
              style={{ border: `1px solid ${moodCfg.color}44`, color: moodCfg.color }}
            >
              ↺ Remix
            </button>
          )}

          {/* Play */}
          {activeComposition && (
            <button
              onClick={player.isPlaying ? handleStop : handlePlay}
              className="rounded-xl py-3 px-5 text-sm font-bold uppercase tracking-wider
                         transition-all duration-200 hover:bg-white/10 active:scale-95"
              style={{ border: "1px solid rgba(255,255,255,0.15)", color: "white" }}
            >
              {player.isPlaying ? "⏸ Pause" : "▶ Play"}
            </button>
          )}

          {/* Stop */}
          {player.isPlaying && (
            <button
              onClick={handleStop}
              className="rounded-xl py-3 px-5 text-sm font-bold uppercase tracking-wider
                         transition-all duration-200 hover:bg-white/10 active:scale-95 opacity-60"
              style={{ border: "1px solid rgba(255,255,255,0.1)" }}
            >
              ■ Stop
            </button>
          )}

          {/* MIDI */}
          {activeComposition && (
            <button
              onClick={handleExportMidi}
              className="rounded-xl py-3 px-5 text-sm font-bold uppercase tracking-wider
                         transition-all duration-200 hover:bg-white/10 active:scale-95 opacity-70"
              style={{ border: "1px solid rgba(255,255,255,0.1)" }}
            >
              ↓ MIDI
            </button>
          )}
        </div>

        {/* Error */}
        {errorMessage && (
          <div className="rounded-lg p-3 text-sm font-mono"
               style={{ background: "rgba(244,63,94,0.15)", border: "1px solid rgba(244,63,94,0.3)", color: "#f43f5e" }}>
            ⚠ {errorMessage}
          </div>
        )}
      </section>

      {/* ── Music visualizer ───────────────────────────────────────────────── */}
      {activeComposition && (
        <MusicVisualizer
          music={activeComposition.music}
          currentNoteIdx={Math.floor(player.transportPosition / 0.5) % activeComposition.music.melody.length}
          isPlaying={player.isPlaying}
          mood={qm.mood}
        />
      )}

      {/* ── Tabs ───────────────────────────────────────────────────────────── */}
      <section className="glassmorphism rounded-2xl overflow-hidden">
        {/* Tab bar */}
        <div className="flex border-b border-white/5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex-1 py-3 text-xs font-mono uppercase tracking-widest
                         transition-all duration-200 relative"
              style={{
                color: activeTab === tab.id ? moodCfg.color : "rgba(255,255,255,0.3)",
                background: activeTab === tab.id ? "rgba(255,255,255,0.03)" : "transparent",
              }}
            >
              {tab.label}
              {activeTab === tab.id && (
                <span
                  className="absolute bottom-0 left-0 right-0 h-0.5"
                  style={{ background: moodCfg.color }}
                />
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="p-4">
          {activeTab === "cloud" && activeComposition && (
            <div className="space-y-3">
              <p className="text-[10px] font-mono opacity-40 text-center">
                Bubble size ∝ measurement probability · Hover for details
              </p>
              <ProbabilityCloud
                quantumResult={activeComposition.quantum_result}
                mood={qm.mood}
                interactive={true}
              />
              <div className="grid grid-cols-2 gap-3 mt-2 sm:grid-cols-4 text-center">
                {[
                  { k: "BPM",     v: activeComposition.music.bpm },
                  { k: "Scale",   v: activeComposition.music.scale_name },
                  { k: "Mode",    v: activeComposition.music.mode ?? "mood" },
                  { k: "ID",      v: `#${activeComposition.composition_id}` },
                ].map(({ k, v }) => (
                  <div key={k}
                       className="rounded-lg py-2 px-3"
                       style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
                    <div className="text-[9px] uppercase tracking-widest opacity-30 mb-0.5">{k}</div>
                    <div className="text-xs font-mono truncate" style={{ color: moodCfg.color }}>{String(v)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "cloud" && !activeComposition && (
            <div className="text-center py-12 space-y-3 opacity-40">
              <div className="text-5xl">⚛</div>
              <p className="text-sm font-mono">Select a mood and collapse the wavefunction to begin</p>
            </div>
          )}

          {activeTab === "circuit" && activeComposition && (
            <CircuitPanel composition={activeComposition} />
          )}

          {activeTab === "qsynth" && (
            <QSynth />
          )}

          {activeTab === "history" && (
            <HistoryPanel history={qm.history} />
          )}
        </div>
      </section>
    </div>
  );
}
