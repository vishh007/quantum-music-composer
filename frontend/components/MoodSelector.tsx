"use client";
/**
 * MoodSelector.tsx – ENHANCED v2
 * ================================
 * Adds a "Genre" toggle to switch between:
 *   - Original mood-based logic (Calm / Dark / Energetic / Chaotic)
 *   - VQC AI-Style genre logic (Jazz / Lo-fi / Classical / Ambient)
 */

import { useState } from "react";

export type SelectionMode = "mood" | "genre";

export interface MoodSelectorProps {
  selectedMood: string;
  selectedGenre: string;
  mode: SelectionMode;
  onMoodChange: (mood: string) => void;
  onGenreChange: (genre: string) => void;
  onModeChange: (mode: SelectionMode) => void;
}

const MOODS = [
  {
    id: "calm",
    label: "CALM",
    bpm: "56–88 BPM",
    icon: "🌊",
    color: "from-blue-500/20 to-blue-600/10",
    border: "border-blue-500/40",
    glow: "shadow-blue-500/20",
    description: "Gentle superposition",
  },
  {
    id: "dark",
    label: "DARK",
    bpm: "48–84 BPM",
    icon: "🌑",
    color: "from-purple-900/30 to-purple-800/10",
    border: "border-purple-700/40",
    glow: "shadow-purple-700/20",
    description: "Minor entanglement",
  },
  {
    id: "energetic",
    label: "ENERGETIC",
    bpm: "110–180 BPM",
    icon: "⚡",
    color: "from-yellow-500/20 to-orange-500/10",
    border: "border-yellow-500/40",
    glow: "shadow-yellow-500/20",
    description: "High amplitude chaos",
  },
  {
    id: "chaotic",
    label: "CHAOTIC",
    bpm: "100–168 BPM",
    icon: "🌀",
    color: "from-rose-500/20 to-red-500/10",
    border: "border-rose-500/40",
    glow: "shadow-rose-500/20",
    description: "Maximum entropy",
  },
];

const GENRES = [
  {
    id: "jazz_swing",
    label: "JAZZ SWING",
    bpm: "100–140 BPM",
    icon: "🎷",
    color: "from-amber-500/20 to-yellow-600/10",
    border: "border-amber-500/40",
    glow: "shadow-amber-500/20",
    description: "VQC · Flat-7 chords",
    badge: "AI",
  },
  {
    id: "lofi",
    label: "LO-FI",
    bpm: "65–90 BPM",
    icon: "📻",
    color: "from-orange-500/20 to-amber-500/10",
    border: "border-orange-500/40",
    glow: "shadow-orange-500/20",
    description: "VQC · Minor pentatonic",
    badge: "AI",
  },
  {
    id: "classical",
    label: "CLASSICAL",
    bpm: "80–120 BPM",
    icon: "🎻",
    color: "from-emerald-500/20 to-green-500/10",
    border: "border-emerald-500/40",
    glow: "shadow-emerald-500/20",
    description: "VQC · Voice leading",
    badge: "AI",
  },
  {
    id: "ambient",
    label: "AMBIENT",
    bpm: "50–75 BPM",
    icon: "✨",
    color: "from-sky-500/20 to-cyan-500/10",
    border: "border-sky-500/40",
    glow: "shadow-sky-500/20",
    description: "VQC · Open 5ths",
    badge: "AI",
  },
];

export default function MoodSelector({
  selectedMood,
  selectedGenre,
  mode,
  onMoodChange,
  onGenreChange,
  onModeChange,
}: MoodSelectorProps) {
  return (
    <div className="space-y-4">
      {/* Mode toggle header */}
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-widest text-white/40">
          {mode === "mood" ? "Select Quantum Mood" : "Select AI Genre Style"}
        </p>
        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-1">
          <button
            onClick={() => onModeChange("mood")}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
              mode === "mood"
                ? "bg-violet-600 text-white shadow-lg shadow-violet-500/30"
                : "text-white/40 hover:text-white/70"
            }`}
          >
            ⚛ Mood
          </button>
          <button
            onClick={() => onModeChange("genre")}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
              mode === "genre"
                ? "bg-amber-600 text-white shadow-lg shadow-amber-500/30"
                : "text-white/40 hover:text-white/70"
            }`}
          >
            🤖 AI Genre
          </button>
        </div>
      </div>

      {/* Mood cards */}
      {mode === "mood" && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {MOODS.map((mood) => {
            const isSelected = selectedMood === mood.id;
            return (
              <button
                key={mood.id}
                onClick={() => onMoodChange(mood.id)}
                className={`relative rounded-xl border p-4 text-left transition-all duration-200 bg-gradient-to-br ${mood.color} ${mood.border} ${
                  isSelected
                    ? `shadow-lg ${mood.glow} ring-1 ring-white/20 scale-[1.02]`
                    : "hover:scale-[1.01] hover:border-white/30 opacity-70 hover:opacity-100"
                }`}
              >
                {isSelected && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-white animate-pulse" />
                )}
                <div className="text-2xl mb-2">{mood.icon}</div>
                <div className={`text-sm font-bold tracking-wide ${isSelected ? "text-white" : "text-white/70"}`}>
                  {mood.label}
                </div>
                <div className="text-xs text-white/40 mt-0.5">{mood.bpm}</div>
                <div className="text-[10px] text-white/30 mt-1">{mood.description}</div>
              </button>
            );
          })}
        </div>
      )}

      {/* Genre cards */}
      {mode === "genre" && (
        <>
          <div className="flex items-center gap-2 text-xs text-amber-400/70 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
            <span>🤖</span>
            <span>AI Genre uses Variational Quantum Circuits (VQC) trained on musical style parameters.</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {GENRES.map((genre) => {
              const isSelected = selectedGenre === genre.id;
              return (
                <button
                  key={genre.id}
                  onClick={() => onGenreChange(genre.id)}
                  className={`relative rounded-xl border p-4 text-left transition-all duration-200 bg-gradient-to-br ${genre.color} ${genre.border} ${
                    isSelected
                      ? `shadow-lg ${genre.glow} ring-1 ring-white/20 scale-[1.02]`
                      : "hover:scale-[1.01] hover:border-white/30 opacity-70 hover:opacity-100"
                  }`}
                >
                  {/* AI Badge */}
                  <span className="absolute top-2 right-2 text-[9px] font-bold bg-amber-500/30 text-amber-300 px-1.5 py-0.5 rounded-full border border-amber-500/30">
                    VQC
                  </span>
                  {isSelected && (
                    <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-white animate-pulse" />
                  )}
                  <div className="text-2xl mb-2">{genre.icon}</div>
                  <div className={`text-sm font-bold tracking-wide ${isSelected ? "text-white" : "text-white/70"}`}>
                    {genre.label}
                  </div>
                  <div className="text-xs text-white/40 mt-0.5">{genre.bpm}</div>
                  <div className="text-[10px] text-white/30 mt-1">{genre.description}</div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
