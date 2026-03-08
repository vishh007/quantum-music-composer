"use client";
/**
 * QSynth.tsx – Live Quantum Keyboard
 * ====================================
 * Interactive Bloch Sphere rendered on Canvas.
 * Theta/Phi sliders send real-time updates to /api/qsynth/state.
 * AudioContext modulates oscillator frequency + filter from quantum state.
 * "Collapse" button triggers /api/qsynth/collapse to lock in a note.
 */

import { useCallback, useEffect, useRef, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface QSynthState {
  amplitudes: { p0: number; p1: number };
  bloch_vector: { x: number; y: number; z: number };
  audio_params: {
    suggested_freq_hz: number;
    suggested_filter_cutoff: number;
    suggested_resonance: number;
    amplitude_mod: number;
  };
  theta: number;
  phi: number;
}

interface CollapsedNote {
  midi_note: number;
  note_name: string;
  p0: number;
  p1: number;
  octave: number;
}

export default function QSynth() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [theta, setTheta] = useState(Math.PI / 4);
  const [phi, setPhi] = useState(Math.PI / 3);
  const [qState, setQState] = useState<QSynthState | null>(null);
  const [collapsedNote, setCollapsedNote] = useState<CollapsedNote | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isCollapsing, setIsCollapsing] = useState(false);
  const [loading, setLoading] = useState(false);

  // Web Audio refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Fetch quantum state from backend ────────────────────────────────────
  const fetchState = useCallback(async (t: number, p: number) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/api/qsynth/state`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ theta: t, phi: p, lam: 0 }),
        });
        if (res.ok) {
          const data: QSynthState = await res.json();
          setQState(data);
          // Update audio in real-time
          if (filterRef.current && oscRef.current) {
            oscRef.current.frequency.setTargetAtTime(
              data.audio_params.suggested_freq_hz, audioCtxRef.current!.currentTime, 0.05
            );
            filterRef.current.frequency.setTargetAtTime(
              data.audio_params.suggested_filter_cutoff, audioCtxRef.current!.currentTime, 0.05
            );
            filterRef.current.Q.setTargetAtTime(
              data.audio_params.suggested_resonance, audioCtxRef.current!.currentTime, 0.05
            );
          }
        }
      } catch {}
    }, 80); // 80ms debounce for smooth real-time feel
  }, []);

  useEffect(() => { fetchState(theta, phi); }, [theta, phi, fetchState]);

  // ── Web Audio: start continuous tone ────────────────────────────────────
  const startAudio = useCallback(async () => {
    if (audioCtxRef.current) return;
    const ctx = new AudioContext();
    audioCtxRef.current = ctx;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.value = qState?.audio_params.suggested_freq_hz || 440;

    filter.type = "lowpass";
    filter.frequency.value = qState?.audio_params.suggested_filter_cutoff || 2000;
    filter.Q.value = qState?.audio_params.suggested_resonance || 1;

    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.1);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    oscRef.current = osc;
    filterRef.current = filter;
    gainRef.current = gain;
    setIsPlaying(true);
  }, [qState]);

  const stopAudio = useCallback(() => {
    if (gainRef.current && audioCtxRef.current) {
      gainRef.current.gain.linearRampToValueAtTime(0, audioCtxRef.current.currentTime + 0.1);
    }
    setTimeout(() => {
      oscRef.current?.stop();
      audioCtxRef.current?.close();
      oscRef.current = null;
      filterRef.current = null;
      gainRef.current = null;
      audioCtxRef.current = null;
      setIsPlaying(false);
    }, 150);
  }, []);

  // ── Collapse: measure the qubit → single note ────────────────────────────
  const collapse = useCallback(async () => {
    setIsCollapsing(true);
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/qsynth/collapse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theta, phi, lam: 0 }),
      });
      if (res.ok) {
        const note: CollapsedNote = await res.json();
        setCollapsedNote(note);

        // Play the collapsed note
        if (!audioCtxRef.current) await startAudio();
        const ctx = audioCtxRef.current!;
        const freq = 440 * Math.pow(2, (note.midi_note - 69) / 12);
        
        const noteOsc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        noteOsc.type = "triangle";
        noteOsc.frequency.value = freq;
        noteGain.gain.setValueAtTime(0.4, ctx.currentTime);
        noteGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
        noteOsc.connect(noteGain);
        noteGain.connect(ctx.destination);
        noteOsc.start();
        noteOsc.stop(ctx.currentTime + 1.5);
      }
    } catch {}
    setLoading(false);
    setIsCollapsing(false);
  }, [theta, phi, startAudio]);

  // ── Bloch Sphere Canvas Renderer ─────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const r = Math.min(W, H) * 0.38;

    ctx.clearRect(0, 0, W, H);

    // Background glow
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.2);
    grd.addColorStop(0, "rgba(99,102,241,0.08)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);

    // Sphere outline
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.strokeStyle = "rgba(139,92,246,0.4)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Equator
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.25, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = "rgba(139,92,246,0.2)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Meridian
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.25, r, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = "rgba(139,92,246,0.2)";
    ctx.stroke();

    // Axes labels
    ctx.fillStyle = "rgba(200,200,255,0.6)";
    ctx.font = "11px monospace";
    ctx.fillText("|0⟩", cx - 10, cy - r - 8);
    ctx.fillText("|1⟩", cx - 10, cy + r + 16);
    ctx.fillText("+X", cx + r + 6, cy + 4);
    ctx.fillText("+Y", cx + 6, cy - r * 0.3);

    // Bloch vector
    const bv = qState?.bloch_vector ?? { x: 0, y: 0, z: 1 };
    // Project 3D → 2D (simple orthographic with z-perspective)
    const px = cx + bv.x * r * 0.85;
    const py = cy - bv.z * r * 0.85 + bv.y * r * 0.2;

    // Vector line
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    const p0 = qState?.amplitudes.p0 ?? 1;
    const hue = Math.round(240 - p0 * 200);
    ctx.strokeStyle = `hsl(${hue}, 90%, 65%)`;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Arrow head
    const angle = Math.atan2(py - cy, px - cx);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - 10 * Math.cos(angle - 0.4), py - 10 * Math.sin(angle - 0.4));
    ctx.lineTo(px - 10 * Math.cos(angle + 0.4), py - 10 * Math.sin(angle + 0.4));
    ctx.closePath();
    ctx.fillStyle = `hsl(${hue}, 90%, 65%)`;
    ctx.fill();

    // State point
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, 2 * Math.PI);
    ctx.fillStyle = `hsl(${hue}, 100%, 75%)`;
    ctx.fill();

    // |0⟩ / |1⟩ probability arcs
    const p1 = 1 - p0;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * p0);
    ctx.strokeStyle = "rgba(99,255,180,0.7)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, -Math.PI / 2 + 2 * Math.PI * p0, -Math.PI / 2 + 2 * Math.PI);
    ctx.strokeStyle = "rgba(255,99,150,0.7)";
    ctx.lineWidth = 3;
    ctx.stroke();
  }, [qState, theta, phi]);

  const p0 = qState?.amplitudes.p0 ?? 1;
  const p1 = qState?.amplitudes.p1 ?? 0;

  return (
    <div className="rounded-xl border border-white/10 bg-black/40 backdrop-blur-sm p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white tracking-wide">⚛ Q-Synth</h2>
          <p className="text-xs text-white/40 mt-0.5">Live Quantum Keyboard · Bloch Sphere</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={isPlaying ? stopAudio : startAudio}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              isPlaying
                ? "bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500/30"
                : "bg-violet-500/20 text-violet-300 border border-violet-500/40 hover:bg-violet-500/30"
            }`}
          >
            {isPlaying ? "■ Stop" : "▶ Play Tone"}
          </button>
          <button
            onClick={collapse}
            disabled={isCollapsing}
            className="px-4 py-1.5 rounded-lg text-sm font-medium bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30 transition-all disabled:opacity-50"
          >
            {isCollapsing ? "Collapsing..." : "⚡ Collapse"}
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Bloch Sphere */}
        <div className="flex-shrink-0">
          <canvas
            ref={canvasRef}
            width={200}
            height={200}
            className="rounded-lg border border-white/5"
          />
          {/* Probability readout */}
          <div className="mt-2 flex gap-2 text-xs">
            <span className="text-green-400">|0⟩ {(p0 * 100).toFixed(1)}%</span>
            <span className="text-pink-400">|1⟩ {(p1 * 100).toFixed(1)}%</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex-1 space-y-4">
          {/* Theta slider */}
          <div>
            <div className="flex justify-between text-xs text-white/60 mb-1">
              <span>θ (polar) = {theta.toFixed(2)} rad</span>
              <span className="text-violet-400">{qState?.audio_params.suggested_freq_hz.toFixed(0)} Hz</span>
            </div>
            <input
              type="range" min={0} max={Math.PI} step={0.02}
              value={theta}
              onChange={(e) => setTheta(parseFloat(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{ background: `linear-gradient(to right, #818cf8 ${(theta / Math.PI) * 100}%, rgba(255,255,255,0.1) 0%)` }}
            />
            <div className="flex justify-between text-[10px] text-white/30 mt-0.5">
              <span>|0⟩ pole</span><span>|1⟩ pole</span>
            </div>
          </div>

          {/* Phi slider */}
          <div>
            <div className="flex justify-between text-xs text-white/60 mb-1">
              <span>φ (azimuthal) = {phi.toFixed(2)} rad</span>
              <span className="text-cyan-400">{qState?.audio_params.suggested_filter_cutoff.toFixed(0)} Hz cutoff</span>
            </div>
            <input
              type="range" min={0} max={2 * Math.PI} step={0.02}
              value={phi}
              onChange={(e) => setPhi(parseFloat(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{ background: `linear-gradient(to right, #22d3ee ${(phi / (2 * Math.PI)) * 100}%, rgba(255,255,255,0.1) 0%)` }}
            />
            <div className="flex justify-between text-[10px] text-white/30 mt-0.5">
              <span>0°</span><span>360°</span>
            </div>
          </div>

          {/* Resonance display */}
          <div className="flex justify-between text-xs text-white/40">
            <span>Resonance Q: {qState?.audio_params.suggested_resonance.toFixed(1)}</span>
            <span>Amplitude mod: {((qState?.audio_params.amplitude_mod ?? 0) * 100).toFixed(0)}%</span>
          </div>

          {/* Bloch vector display */}
          {qState && (
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              {["x", "y", "z"].map((axis) => (
                <div key={axis} className="rounded-md bg-white/5 py-1 px-2">
                  <div className="text-white/40">{axis.toUpperCase()}</div>
                  <div className="text-white font-mono">
                    {qState.bloch_vector[axis as keyof typeof qState.bloch_vector].toFixed(3)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Collapsed note display */}
      {collapsedNote && (
        <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-3 flex items-center gap-4">
          <div className="text-3xl font-bold text-cyan-400">{collapsedNote.note_name}</div>
          <div className="text-xs text-white/50 space-y-0.5">
            <div>MIDI {collapsedNote.midi_note} · Octave {collapsedNote.octave}</div>
            <div>P(|0⟩)={collapsedNote.p0} · P(|1⟩)={collapsedNote.p1}</div>
          </div>
          <div className="ml-auto text-xs text-cyan-400/60">Wavefunction collapsed ⚡</div>
        </div>
      )}
    </div>
  );
}
