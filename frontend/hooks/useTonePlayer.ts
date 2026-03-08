"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Tone from "tone";

interface DrumHit { step: number; velocity: number; }
interface MusicNote { midi: number; velocity: number; position: number; }
interface ChordNote { midi: number; }
interface Chord { notes: ChordNote[]; position: number; duration: string; velocity: number; }
interface BassNote { midi: number; position: number; duration: string; velocity: number; }
interface ArpNote { midi: number; position: number; duration: string; velocity: number; }
interface Effects { filter_cutoff?: number; resonance?: number; reverb_wet?: number; delay_time?: string; saturation?: number; chorus_depth?: number; }
interface MusicData { bpm: number; melody: MusicNote[]; rhythm: string[]; chords?: Chord[]; bassline?: BassNote[]; drums?: { kick?: DrumHit[]; snare?: DrumHit[]; hihat?: DrumHit[]; ride?: DrumHit[]; }; arpeggios?: ArpNote[]; effects?: Effects; }

export function useTonePlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [transportPosition, setTransportPosition] = useState(0);
  const [bpm, setBpm] = useState(120);
  const pianoRef = useRef<Tone.PolySynth | null>(null);
  const bassRef = useRef<Tone.MonoSynth | null>(null);
  const padRef = useRef<Tone.PolySynth | null>(null);
  const kickRef = useRef<Tone.MembraneSynth | null>(null);
  const snareRef = useRef<Tone.NoiseSynth | null>(null);
  const hihatRef = useRef<Tone.MetalSynth | null>(null);
  const rideRef = useRef<Tone.MetalSynth | null>(null);
  const reverbRef = useRef<Tone.Reverb | null>(null);
  const delayRef = useRef<Tone.FeedbackDelay | null>(null);
  const filterRef = useRef<Tone.Filter | null>(null);
  const chorusRef = useRef<Tone.Chorus | null>(null);
  const distortRef = useRef<Tone.Distortion | null>(null);
  const partsRef = useRef<Tone.Part[]>([]);
  const posLoopRef = useRef<number | null>(null);

  useEffect(() => {
    (async () => {
      pianoRef.current = new Tone.PolySynth(Tone.Synth, { oscillator: { type: "triangle" }, envelope: { attack: 0.005, decay: 0.3, sustain: 0.4, release: 1.2 }, volume: -8 });
      bassRef.current = new Tone.MonoSynth({ oscillator: { type: "sawtooth" }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.6, release: 0.8 }, filterEnvelope: { attack: 0.01, decay: 0.1, sustain: 0.4, release: 0.5, baseFrequency: 100, octaves: 2.5 }, volume: -10 });
      padRef.current = new Tone.PolySynth(Tone.Synth, { oscillator: { type: "sine" }, envelope: { attack: 0.8, decay: 0.3, sustain: 0.7, release: 2 }, volume: -16 });
      kickRef.current = new Tone.MembraneSynth({ pitchDecay: 0.05, octaves: 6, envelope: { attack: 0.001, decay: 0.4, sustain: 0.01, release: 1 }, volume: -6 });
      snareRef.current = new Tone.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.1 }, volume: -10 });
      hihatRef.current = new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.1, release: 0.05 }, harmonicity: 5.1, modulationIndex: 32, resonance: 4000, octaves: 1.5, volume: -18 });
      rideRef.current = new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.3, release: 0.1 }, harmonicity: 3.1, modulationIndex: 16, resonance: 3200, octaves: 1.2, volume: -20 });
      reverbRef.current = new Tone.Reverb({ decay: 2.5, wet: 0.25 }); await reverbRef.current.generate();
      delayRef.current = new Tone.FeedbackDelay({ delayTime: "8n", feedback: 0.3, wet: 0.15 });
      filterRef.current = new Tone.Filter({ frequency: 4000, type: "lowpass", rolloff: -24 });
      chorusRef.current = new Tone.Chorus({ frequency: 1.5, delayTime: 3.5, depth: 0.3, wet: 0.2 });
      distortRef.current = new Tone.Distortion({ distortion: 0.1, wet: 0 });
      pianoRef.current.chain(filterRef.current, reverbRef.current, delayRef.current, Tone.getDestination());
      padRef.current.chain(chorusRef.current, reverbRef.current, Tone.getDestination());
      bassRef.current.chain(distortRef.current, Tone.getDestination());
      kickRef.current.toDestination(); snareRef.current.toDestination(); hihatRef.current.toDestination(); rideRef.current.toDestination();
    })();
    return () => { if (posLoopRef.current) cancelAnimationFrame(posLoopRef.current); [pianoRef, bassRef, padRef, kickRef, snareRef, hihatRef, rideRef, reverbRef, delayRef, filterRef, chorusRef, distortRef].forEach(r => r.current?.dispose()); };
  }, []);

  const startPosLoop = useCallback(() => { const u = () => { if (Tone.Transport.state === "started") { setTransportPosition(Tone.Transport.seconds); posLoopRef.current = requestAnimationFrame(u); } }; u(); }, []);
  const stopPosLoop = useCallback(() => { if (posLoopRef.current) { cancelAnimationFrame(posLoopRef.current); posLoopRef.current = null; } }, []);
  const applyFx = useCallback((fx?: Effects) => { if (!fx) return; if (filterRef.current && fx.filter_cutoff) filterRef.current.frequency.rampTo(fx.filter_cutoff, 0.5); if (filterRef.current && fx.resonance) filterRef.current.Q.rampTo(fx.resonance, 0.5); if (reverbRef.current && fx.reverb_wet !== undefined) reverbRef.current.wet.rampTo(fx.reverb_wet, 0.5); if (delayRef.current && fx.delay_time) delayRef.current.delayTime.value = fx.delay_time as any; if (distortRef.current && fx.saturation !== undefined) distortRef.current.wet.rampTo(fx.saturation, 0.5); if (chorusRef.current && fx.chorus_depth !== undefined) chorusRef.current.depth = fx.chorus_depth; }, []);

  const play = useCallback(async (m: MusicData) => {
    if (!pianoRef.current) return;
    await Tone.start(); await Tone.getContext().resume();
    partsRef.current.forEach(p => p.dispose()); partsRef.current = []; Tone.Transport.stop(); Tone.Transport.cancel(); Tone.Transport.position = 0; Tone.Transport.bpm.value = m.bpm; setBpm(m.bpm); applyFx(m.effects);
    if (m.melody?.length) { const mp = new Tone.Part((t, n) => { pianoRef.current?.triggerAttackRelease(Tone.Frequency(n.midi, "midi").toFrequency(), m.rhythm[n.position % m.rhythm.length], t, n.velocity / 127); }, m.melody.map((n, i) => ({ time: i * 0.5, ...n }))); mp.loop = true; mp.loopEnd = (m.melody.length * 0.5) + "s"; mp.start(0); partsRef.current.push(mp); }
    if (m.chords?.length && padRef.current) { const cp = new Tone.Part((t, c) => { padRef.current?.triggerAttackRelease(c.notes.map(n => Tone.Frequency(n.midi, "midi").toFrequency()), c.duration, t, c.velocity / 127); }, m.chords.map(c => ({ time: c.position * 2, ...c }))); cp.loop = true; cp.loopEnd = m.chords.length * 2; cp.start(0); partsRef.current.push(cp); }
    if (m.bassline?.length && bassRef.current) { const bp = new Tone.Part((t, n) => { bassRef.current?.triggerAttackRelease(Tone.Frequency(n.midi, "midi").toFrequency(), n.duration, t, n.velocity / 127); }, m.bassline.map(n => ({ time: n.position * 2, ...n }))); bp.start(0); partsRef.current.push(bp); }
    if (m.drums) { const dm = [{ ref: kickRef, key: "kick", dur: "8n" }, { ref: snareRef, key: "snare", dur: "8n" }, { ref: hihatRef, key: "hihat", dur: "16n" }, { ref: rideRef, key: "ride", dur: "16n" }] as const; for (const { ref, key, dur } of dm) { const hits = m.drums[key as keyof typeof m.drums]; if (!hits?.length || !ref.current) continue; const p = new Tone.Part((t, h) => { if (key === "kick") (ref.current as Tone.MembraneSynth).triggerAttackRelease("C1", dur, t, h.velocity / 127); else (ref.current as any).triggerAttackRelease(dur, t, h.velocity / 127); }, hits.map(h => ({ time: (h.step / 16) * 4, ...h }))); p.loop = true; p.loopEnd = "4m"; p.start(0); partsRef.current.push(p); } }
    setIsPlaying(true); setTransportPosition(0); Tone.Transport.start(); startPosLoop(); setTimeout(() => stop(), (Math.max(m.melody?.length ?? 0, m.chords?.length ?? 0) * 2 + 8) * 1000);
  }, [applyFx, startPosLoop]);

  const stop = useCallback(() => { Tone.Transport.stop(); Tone.Transport.cancel(); stopPosLoop(); partsRef.current.forEach(p => p.dispose()); partsRef.current = []; setIsPlaying(false); setTransportPosition(0); }, [stopPosLoop]);
  const pause = useCallback(() => { Tone.Transport.pause(); stopPosLoop(); setIsPlaying(false); }, [stopPosLoop]);
  const resume = useCallback(async () => { await Tone.start(); Tone.Transport.start(); startPosLoop(); setIsPlaying(true); }, [startPosLoop]);
  const applyContinuousState = useCallback((a: { suggested_freq_hz: number; suggested_filter_cutoff: number; suggested_resonance: number }) => { if (filterRef.current) { filterRef.current.frequency.rampTo(a.suggested_filter_cutoff, 0.1); filterRef.current.Q.rampTo(a.suggested_resonance, 0.1); } }, []);

  return { play, stop, pause, resume, isPlaying, transportPosition, bpm, applyContinuousState };
}
