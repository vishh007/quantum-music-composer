/**
 * Main page — renders the waveform background and QuantumComposer.
 * Keeps the page component clean by delegating all logic to child components.
 */
"use client";

import { useState } from "react";
import QuantumComposer from "../components/QuantumComposer";
import WaveformBackground from "../components/WaveformBackground";
import type { Mood } from "../lib/types";

export default function Home() {
  // Lifted mood state so background reacts to mood changes
  const [mood, setMood] = useState<Mood>("calm");
  const [isActive, setIsActive] = useState(false);

  return (
    <main className="relative min-h-screen scanlines">
      {/* Animated canvas background */}
      <WaveformBackground mood={mood} isActive={isActive} />

      {/* Scrollable content layer */}
      <div className="relative z-10 min-h-screen pb-24">
        <QuantumComposer
          onMoodChange={setMood}
          onPlayStateChange={setIsActive}
        />
      </div>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 z-20 pointer-events-none">
        <div className="flex items-center justify-center py-2">
          <p className="text-[9px] font-mono opacity-20 tracking-widest uppercase">
            Quantum Music Composer · Qiskit + Tone.js + D3 · All measurements are irreversible
          </p>
        </div>
      </footer>
    </main>
  );
}
