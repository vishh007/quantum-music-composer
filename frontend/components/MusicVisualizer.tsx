/**
 * MusicVisualizer
 * Displays the generated melody as an animated piano-roll-style strip.
 * Active note highlights sync to the Tone.js player position.
 */
"use client";

import { useEffect, useRef } from "react";
import type { MusicData, Mood } from "../lib/types";

interface MusicVisualizerProps {
  music: MusicData;
  currentNoteIdx: number;
  isPlaying: boolean;
  mood: Mood;
}

const MOOD_COLORS: Record<Mood, { primary: string; dim: string }> = {
  calm:     { primary: "#38bdf8", dim: "rgba(56,189,248,0.2)" },
  dark:     { primary: "#a78bfa", dim: "rgba(167,139,250,0.2)" },
  energetic:{ primary: "#fb923c", dim: "rgba(251,146,60,0.2)" },
  chaotic:  { primary: "#f43f5e", dim: "rgba(244,63,94,0.2)" },
};

// Map MIDI 0–127 to y-position within a display range
const MIDI_MIN = 36;
const MIDI_MAX = 96;

export default function MusicVisualizer({
  music,
  currentNoteIdx,
  isPlaying,
  mood,
}: MusicVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { primary, dim } = MOOD_COLORS[mood];
  const animRef = useRef<number>(0);
  const scrollRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    const noteW = 36;
    const gap    = 6;
    const stride = noteW + gap;
    const totalW = music.melody.length * stride + 60;

    const midiRange = MIDI_MAX - MIDI_MIN;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      // Background fade
      ctx.fillStyle = "rgba(3,7,18,0.1)";
      ctx.fillRect(0, 0, W, H);

      // Auto-scroll to keep active note visible
      const targetScroll = Math.max(0, currentNoteIdx * stride - W / 2 + stride / 2);
      scrollRef.current += (targetScroll - scrollRef.current) * 0.08;
      const scrollX = scrollRef.current;

      // ── Piano roll lines ────────────────────────────────────────────
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
      ctx.lineWidth = 0.5;
      for (let row = 0; row <= 8; row++) {
        const y = (H / 8) * row;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // ── Notes ───────────────────────────────────────────────────────
      music.melody.forEach((note, i) => {
        const x = i * stride - scrollX + 30;
        if (x < -noteW || x > W + noteW) return;

        const normMidi = (note.midi - MIDI_MIN) / midiRange;
        const y = H - normMidi * (H - 20) - 12;

        const isActive = i === currentNoteIdx;
        const isNear   = Math.abs(i - currentNoteIdx) <= 2;

        // Note bar
        const barH = 8 + (note.velocity / 127) * 14;

        // Glow for active
        if (isActive) {
          ctx.shadowColor = primary;
          ctx.shadowBlur  = 18;
        } else {
          ctx.shadowBlur = 0;
        }

        ctx.fillStyle = isActive ? primary : isNear ? `${primary}99` : dim;
        ctx.beginPath();
        ctx.roundRect(x, y - barH / 2, noteW, barH, 3);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Note name label
        if (isActive || isNear) {
          ctx.fillStyle = isActive ? "white" : "rgba(255,255,255,0.5)";
          ctx.font = `${isActive ? "bold " : ""}9px monospace`;
          ctx.textAlign = "center";
          ctx.fillText(note.note_name, x + noteW / 2, y - barH / 2 - 3);
        }

        // Velocity bar (at bottom)
        const velH = (note.velocity / 127) * 16;
        ctx.fillStyle = isActive ? `${primary}cc` : `${primary}33`;
        ctx.fillRect(x + 1, H - velH - 2, noteW - 2, velH);
      });

      // ── Playhead ────────────────────────────────────────────────────
      const playheadX = currentNoteIdx * stride - scrollRef.current + 30 + noteW / 2;
      ctx.strokeStyle = primary;
      ctx.lineWidth   = 2;
      ctx.globalAlpha = isPlaying ? 0.8 : 0.3;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(playheadX, 0);
      ctx.lineTo(playheadX, H);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // ── Rhythm label strip ──────────────────────────────────────────
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.font = "7px monospace";
      ctx.textAlign = "center";
      music.rhythm.forEach((dur, i) => {
        const x = i * stride - scrollRef.current + 30 + noteW / 2;
        if (x < 0 || x > W) return;
        ctx.fillText(dur, x, H - 4);
      });

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [music, currentNoteIdx, isPlaying, mood, primary, dim]);

  return (
    <div className="relative w-full rounded-xl overflow-hidden"
         style={{ background: "rgba(0,0,0,0.4)", border: `1px solid ${MOOD_COLORS[mood].dim}` }}>
      {/* Stats bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/5">
        <span className="text-xs font-mono opacity-60">
          {music.melody.length} notes · {music.scale_name} · {music.bpm} BPM
        </span>
        <span className="text-xs font-mono" style={{ color: MOOD_COLORS[mood].primary }}>
          note {currentNoteIdx + 1}/{music.melody.length}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={700}
        height={180}
        style={{ width: "100%", height: 180, display: "block" }}
        aria-label="Music visualizer piano roll"
      />

      {/* Harmony layers indicator */}
      <div className="flex items-center gap-2 px-4 py-2 border-t border-white/5">
        <span className="text-[10px] opacity-40 font-mono">HARMONY</span>
        {music.harmony.map((layer) => (
          <div key={layer.layer}
               className="flex items-center gap-1 rounded-md px-2 py-0.5"
               style={{ background: `${MOOD_COLORS[mood].dim}`, fontSize: 10 }}>
            <span className="font-mono opacity-70">
              {layer.notes.map((n) => n.note_name).join(" ")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
