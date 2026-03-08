// ── Quantum result from the backend ─────────────────────────────────────────
export interface QuantumResult {
  counts: Record<string, number>;
  probabilities: Record<string, number>;
  entropy: number;
  normalized_entropy: number;
  entanglement_score: number;
  total_shots: number;
  n_unique_outcomes: number;
}

// ── Music data ───────────────────────────────────────────────────────────────
export interface MelodyNote {
  midi: number;
  note_name: string;
  velocity: number;
  probability: number;
  bitstring: string;
  position: number;
}

export interface HarmonyNote {
  midi: number;
  note_name: string;
}

export interface HarmonyLayer {
  layer: number;
  notes: HarmonyNote[];
  volume: number;
  intervals: number[];
}

export interface Dynamics {
  peak_velocity: number;
  min_velocity: number;
  average_velocity: number;
  dynamic_range: number;
}

export interface MusicData {
  bpm: number;
  melody: MelodyNote[];
  rhythm: string[];
  harmony: HarmonyLayer[];
  bassline: MelodyNote[];
  dynamics: Dynamics;
  scale_name: string;
  entropy_score: number;
  entanglement_score: number;
  total_notes: number;
}

// ── Full composition ─────────────────────────────────────────────────────────
export interface Composition {
  composition_id: string;
  mood: Mood;
  quantum_result: QuantumResult;
  music: MusicData;
  circuit_diagram: string;
  circuit_depth: number;
  n_qubits: number;
  backend_used: string;
  created_at: string;
}

// ── History summary item ─────────────────────────────────────────────────────
export interface HistoryItem {
  composition_id: string;
  mood: Mood;
  bpm: number;
  scale_name: string;
  entropy: number;
  entanglement: number;
  n_qubits: number | string;
  backend_used: string;
  created_at: string;
}

// ── API request ──────────────────────────────────────────────────────────────
export interface ComposeRequest {
  mood: Mood;
  use_real_hardware: boolean;
  backend_name?: string;
  seed?: number;
}

// ── Mood type ────────────────────────────────────────────────────────────────
export type Mood = "calm" | "chaotic" | "dark" | "energetic";

export interface MoodConfig {
  label: string;
  emoji: string;
  color: string;
  glow: string;
  description: string;
  bpmHint: string;
}

export const MOOD_CONFIGS: Record<Mood, MoodConfig> = {
  calm: {
    label: "Calm",
    emoji: "🌊",
    color: "#38bdf8",
    glow: "rgba(56,189,248,0.4)",
    description: "Low entropy · Gentle superposition · No entanglement",
    bpmHint: "56–88 BPM",
  },
  dark: {
    label: "Dark",
    emoji: "🌑",
    color: "#a78bfa",
    glow: "rgba(167,139,250,0.4)",
    description: "Minor scale · Partial entanglement · Phase kick",
    bpmHint: "48–84 BPM",
  },
  energetic: {
    label: "Energetic",
    emoji: "⚡",
    color: "#fb923c",
    glow: "rgba(251,146,60,0.4)",
    description: "High amplitude · Cross-qubit coupling · D major",
    bpmHint: "110–180 BPM",
  },
  chaotic: {
    label: "Chaotic",
    emoji: "🌀",
    color: "#f43f5e",
    glow: "rgba(244,63,94,0.4)",
    description: "Maximum entropy · Full entanglement · Chromatic",
    bpmHint: "100–168 BPM",
  },
};

// ── Player state ─────────────────────────────────────────────────────────────
export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "stopped";

export interface BackendInfo {
  name: string;
  n_qubits: number;
  status: string;
  pending_jobs: number;
}
