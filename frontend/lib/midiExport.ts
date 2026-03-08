/**
 * MIDI Export
 * Converts a Composition into a downloadable .mid file
 * using @tonejs/midi.
 */
import { Midi } from "@tonejs/midi";
import type { Composition } from "./types";

export function exportMidi(composition: Composition): void {
  const { music, mood, composition_id } = composition;
  const midi = new Midi();
  midi.header.setTempo(music.bpm);

  // ── Melody track ──────────────────────────────────────────────────────────
  const melodyTrack = midi.addTrack();
  melodyTrack.name = `Quantum Melody (${mood})`;

  let time = 0;
  const beatDuration = 60 / music.bpm; // seconds per beat

  music.melody.forEach((note, i) => {
    const rhythmToken = music.rhythm[i % music.rhythm.length];
    const duration = tokenToSeconds(rhythmToken, beatDuration);

    melodyTrack.addNote({
      midi: note.midi,
      time,
      duration,
      velocity: note.velocity / 127,
    });

    time += duration;
  });

  // ── Harmony tracks ────────────────────────────────────────────────────────
  music.harmony.forEach((layer, layerIdx) => {
    const harmonyTrack = midi.addTrack();
    harmonyTrack.name = `Harmony Layer ${layerIdx + 1}`;

    // Play harmony chord once at start, repeat every 4 beats
    const chordDuration = beatDuration * 4;
    const totalTime = time;
    let t = 0;
    while (t < totalTime) {
      layer.notes.forEach((n) => {
        harmonyTrack.addNote({
          midi: n.midi,
          time: t,
          duration: chordDuration * 0.9,
          velocity: layer.volume,
        });
      });
      t += chordDuration;
    }
  });

  // ── Bassline track ────────────────────────────────────────────────────────
  if (music.bassline.length > 0) {
    const bassTrack = midi.addTrack();
    bassTrack.name = "Quantum Bassline";

    let bassTime = 0;
    music.bassline.forEach((note) => {
      const duration = beatDuration * 0.5; // eighth-note bass
      bassTrack.addNote({
        midi: note.midi,
        time: bassTime,
        duration,
        velocity: note.velocity / 127,
      });
      bassTime += duration;
    });
  }

  // ── Download ──────────────────────────────────────────────────────────────
  const bytes = midi.toArray();
  const blob = new Blob([bytes], { type: "audio/midi" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `quantum_${mood}_${composition_id}.mid`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── Duration token → seconds ─────────────────────────────────────────────────
function tokenToSeconds(token: string, beatDuration: number): number {
  const map: Record<string, number> = {
    "32n": beatDuration * 0.125,
    "16n": beatDuration * 0.25,
    "8n":  beatDuration * 0.5,
    "8n.": beatDuration * 0.75,
    "4n":  beatDuration,
    "4n.": beatDuration * 1.5,
    "2n":  beatDuration * 2,
    "1n":  beatDuration * 4,
  };
  return map[token] ?? beatDuration * 0.5;
}
