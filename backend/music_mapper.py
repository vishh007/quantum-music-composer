"""
Music Mapper - ENHANCED v2
===========================
New features:
  • map_phase_to_effects()   – maps quantum phase data → filter cutoff / resonance
  • map_vqc_to_music()       – genre-aware music generation from VQC results
  • Genre scale definitions  – jazz, lofi, classical, ambient
"""

import math
from typing import Dict, List, Optional, Tuple

# ── Scale definitions ────────────────────────────────────────────────────────
SCALES: Dict[str, dict] = {
    "calm": {
        "notes": [60, 62, 64, 67, 69, 72, 74, 76, 79],
        "name": "C Major Pentatonic",
        "bpm_range": (70, 95),
        "octave_spread": 1,
        "root": 60,
    },
    "chaotic": {
        "notes": list(range(60, 73)),
        "name": "Chromatic",
        "bpm_range": (120, 160),
        "octave_spread": 2,
        "root": 60,
    },
    "dark": {
        "notes": [57, 59, 60, 62, 64, 65, 67, 69, 71, 72],
        "name": "A Natural Minor",
        "bpm_range": (65, 90),
        "octave_spread": 1,
        "root": 57,
    },
    "energetic": {
        "notes": [62, 64, 66, 67, 69, 71, 73, 74, 76, 78],
        "name": "D Major",
        "bpm_range": (120, 145),
        "octave_spread": 2,
        "root": 62,
    },
}

# ── VQC Genre scales ─────────────────────────────────────────────────────────
GENRE_SCALES: Dict[str, dict] = {
    "jazz_swing": {
        "notes": [60, 62, 63, 65, 67, 68, 70, 72, 74, 75, 77],  # C blues/jazz
        "name": "C Jazz (Blues + b7)",
        "bpm_range": (100, 140),
        "root": 60,
        "octave_spread": 2,
        # Jazz-specific chord voicings: maj7, min7, dom7, dim7
        "chords": [[0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 10], [0, 3, 6, 9]],
        "rhythm_feel": "swing",    # triplet-based durations
        "swing_ratio": 0.67,       # long-short swing ratio
    },
    "lofi": {
        "notes": [57, 60, 62, 63, 65, 67, 70, 72],  # A minor pentatonic
        "name": "A Minor Pentatonic (Lo-fi)",
        "bpm_range": (65, 90),
        "root": 57,
        "octave_spread": 1,
        "chords": [[0, 3, 7], [5, 8, 12], [7, 10, 14], [2, 5, 9]],
        "rhythm_feel": "laid_back",
        "swing_ratio": 0.55,
    },
    "classical": {
        "notes": [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79],  # C major
        "name": "C Major (Classical)",
        "bpm_range": (80, 120),
        "root": 60,
        "octave_spread": 2,
        "chords": [[0, 4, 7], [5, 9, 12], [7, 11, 14], [2, 5, 9], [4, 7, 11]],
        "rhythm_feel": "straight",
        "swing_ratio": 0.5,
    },
    "ambient": {
        "notes": [60, 62, 64, 67, 69, 72, 74, 76],  # C major pentatonic
        "name": "C Major Pentatonic (Ambient)",
        "bpm_range": (50, 75),
        "root": 60,
        "octave_spread": 1,
        "chords": [[0, 7, 12], [5, 12, 19], [7, 14, 19]],  # open 5ths
        "rhythm_feel": "sparse",
        "swing_ratio": 0.5,
    },
}

# ── Chord progressions ───────────────────────────────────────────────────────
CHORD_PROGRESSIONS: Dict[str, List[List[int]]] = {
    "calm":     [[0,4,7], [7,11,14], [5,9,12], [0,4,7]],
    "dark":     [[0,3,7], [7,10,14], [5,8,12], [0,3,7]],
    "energetic":[[0,4,7], [5,9,12], [7,11,14], [0,4,7]],
    "chaotic":  [[0,3,6], [0,4,8], [0,5,9], [0,3,7]],
}

DRUM_PATTERNS: Dict[str, Dict[str, List[Tuple[int, int]]]] = {
    "calm": {
        "kick":  [(0,80), (8,60)],
        "snare": [(4,70), (12,70)],
        "hihat": [(i, 40 if i%2==0 else 30) for i in range(0,16,2)],
    },
    "energetic": {
        "kick":  [(0,90), (3,70), (6,80), (9,70), (12,85)],
        "snare": [(4,85), (12,85)],
        "hihat": [(i, 50 if i%2==0 else 35) for i in range(16)],
    },
    "dark": {
        "kick":  [(0,75), (6,60), (10,65)],
        "snare": [(4,70), (12,75), (14,50)],
        "hihat": [(i, 45 if i%4==0 else 30) for i in range(0,16,2)],
    },
    "chaotic": {
        "kick":  [(0,85),(3,70),(5,75),(7,65),(10,80),(13,70)],
        "snare": [(2,75),(6,80),(9,70),(14,75)],
        "hihat": [(i, 55 if i%3==0 else 40) for i in range(16)],
    },
    "jazz_swing": {
        "kick":  [(0,75), (6,55), (10,65)],
        "snare": [(4,70), (10,65), (14,60)],  # Ghost notes
        "hihat": [(0,60),(2,35),(4,60),(6,35),(8,60),(10,35),(12,60),(14,35)],  # Swing
        "ride":  [(0,70),(3,65),(6,70),(9,65),(12,70)],   # Ride cymbal
    },
    "lofi": {
        "kick":  [(0,70), (9,55)],
        "snare": [(4,65), (12,60)],
        "hihat": [(i, 35 if i%4==0 else 25) for i in range(0,16,2)],
    },
    "classical": {
        "kick":  [(0,60), (8,55)],
        "snare": [],
        "hihat": [],
    },
    "ambient": {
        "kick":  [(0,50)],
        "snare": [],
        "hihat": [],
    },
}

DURATION_OPTIONS = ["32n", "16n", "8n", "8n.", "4n", "4n.", "2n"]


# ══════════════════════════════════════════════════════════════════════════════
# PUBLIC API
# ══════════════════════════════════════════════════════════════════════════════

def map_to_music(quantum_result: dict, mood: str) -> dict:
    """Original mood-based music mapping (preserved for backward compatibility)."""
    mood = mood.lower()
    scale_cfg = SCALES.get(mood, SCALES["calm"])
    probabilities = quantum_result["probabilities"]
    entropy = quantum_result["normalized_entropy"]
    entanglement = quantum_result["entanglement_score"]

    bpm_min, bpm_max = scale_cfg["bpm_range"]
    bpm = int(bpm_min + entropy * (bpm_max - bpm_min))

    melody = _generate_melody(probabilities, scale_cfg, mood)
    rhythm = _generate_rhythm(probabilities, entropy)
    harmony = _generate_harmony_layers(entanglement, mood, scale_cfg["notes"])
    chord_progression = _generate_chord_progression(mood, scale_cfg, entanglement)
    bassline = _generate_bassline_from_chords(chord_progression, mood)
    drums = _generate_drum_pattern(mood, entropy)
    arpeggios = _generate_arpeggios(chord_progression, entanglement)
    dynamics = _generate_dynamics(probabilities)

    return {
        "bpm": bpm,
        "melody": melody,
        "rhythm": rhythm,
        "harmony": harmony,
        "chords": chord_progression,
        "bassline": bassline,
        "drums": drums,
        "arpeggios": arpeggios,
        "dynamics": dynamics,
        "scale_name": scale_cfg["name"],
        "entropy_score": round(entropy, 4),
        "entanglement_score": round(entanglement, 4),
        "total_notes": len(melody),
        "mode": "mood",
    }


def map_vqc_to_music(quantum_result: dict) -> dict:
    """
    NEW: Genre-aware music mapping from VQC quantum results.
    Uses genre-specific scales, rhythmic feel, and chord voicings.
    """
    genre = quantum_result.get("genre", "lofi")
    scale_cfg = GENRE_SCALES.get(genre, GENRE_SCALES["lofi"])
    probabilities = quantum_result["probabilities"]
    entropy = quantum_result["normalized_entropy"]
    entanglement = quantum_result["entanglement_score"]

    bpm_range = quantum_result.get("bpm_range", scale_cfg["bpm_range"])
    bpm = int(bpm_range[0] + entropy * (bpm_range[1] - bpm_range[0]))

    melody = _generate_melody_genre(probabilities, scale_cfg, genre)
    rhythm = _generate_rhythm_genre(probabilities, entropy, scale_cfg)
    harmony = _generate_harmony_genre(entanglement, scale_cfg)
    chord_progression = _generate_chord_progression_genre(scale_cfg, entanglement)
    bassline = _generate_bassline_from_chords(chord_progression, genre)
    drums = _generate_drum_pattern(genre, entropy)
    arpeggios = _generate_arpeggios(chord_progression, entanglement)
    dynamics = _generate_dynamics(probabilities)
    effects = map_phase_to_effects(quantum_result)

    return {
        "bpm": bpm,
        "melody": melody,
        "rhythm": rhythm,
        "harmony": harmony,
        "chords": chord_progression,
        "bassline": bassline,
        "drums": drums,
        "arpeggios": arpeggios,
        "dynamics": dynamics,
        "effects": effects,
        "scale_name": scale_cfg["name"],
        "genre": genre,
        "entropy_score": round(entropy, 4),
        "entanglement_score": round(entanglement, 4),
        "total_notes": len(melody),
        "mode": "vqc_genre",
    }


def map_phase_to_effects(quantum_result: dict) -> dict:
    """
    NEW: Map quantum phase data (from probabilities + entropy) to audio effects.
    Returns filter cutoff, resonance, reverb wet, and delay time.
    """
    entropy = quantum_result["normalized_entropy"]
    entanglement = quantum_result["entanglement_score"]
    probs = list(quantum_result["probabilities"].values())

    # Spectral spread (std dev of probability distribution)
    prob_mean = sum(probs) / len(probs)
    prob_std = math.sqrt(sum((p - prob_mean)**2 for p in probs) / len(probs))

    # Filter cutoff: entropy → open (bright) or closed (dark)
    # Low entropy (calm) = low cutoff (200Hz), high entropy = open (8kHz)
    filter_cutoff = 200 + entropy * 7800

    # Resonance: entanglement → how resonant/peaked the filter is
    resonance = 0.5 + entanglement * 9.5   # 0.5–10

    # Reverb: prob_std (spread) → spaciousness
    # Narrow distribution = dry, spread = wet
    reverb_wet = 0.1 + prob_std * 4.0
    reverb_wet = min(0.7, reverb_wet)

    # Delay time: mapped to musical subdivisions based on entropy
    delay_options = ["16n", "8n", "8n.", "4n"]
    delay_idx = int(entropy * (len(delay_options) - 1))
    delay_time = delay_options[delay_idx]

    # Distortion/saturation: high entanglement → harmonic saturation
    saturation = entanglement * 0.6   # 0–0.6

    # Chorus: phase spread → stereo width
    chorus_depth = prob_std * 2.0
    chorus_depth = min(1.0, chorus_depth)

    return {
        "filter_cutoff": round(filter_cutoff, 1),
        "resonance": round(resonance, 3),
        "reverb_wet": round(reverb_wet, 3),
        "delay_time": delay_time,
        "saturation": round(saturation, 3),
        "chorus_depth": round(chorus_depth, 3),
        "description": (
            f"{'Bright' if entropy > 0.5 else 'Dark'} filter, "
            f"{'resonant' if entanglement > 0.3 else 'smooth'} character"
        ),
    }


# ══════════════════════════════════════════════════════════════════════════════
# PRIVATE HELPERS – MOOD MODE
# ══════════════════════════════════════════════════════════════════════════════

def _generate_melody(probabilities, scale_cfg, mood):
    notes = scale_cfg["notes"]
    octave_spread = scale_cfg["octave_spread"]
    sorted_items = sorted(probabilities.items(), key=lambda x: x[1], reverse=True)
    n_notes = min(16, len(sorted_items))
    melody = []
    prev_midi = notes[0]

    for position, (bitstring, prob) in enumerate(sorted_items[:n_notes]):
        clean_bs = bitstring.replace(" ", "")
        bit_val = int(clean_bs, 2)
        note_idx = bit_val % len(notes)
        midi_note = notes[note_idx]
        if octave_spread > 1:
            upper_bits = bit_val >> (len(clean_bs) // 2)
            midi_note = min(127, midi_note + (upper_bits % octave_spread) * 12)
        if position > 0 and abs(midi_note - prev_midi) > 12:
            midi_note += -12 if midi_note > prev_midi else 12
        prev_midi = midi_note
        velocity = max(50, min(127, int(50 + prob * 77)))
        melody.append({
            "midi": midi_note, "note_name": _midi_to_name(midi_note),
            "velocity": velocity, "probability": round(prob, 6),
            "bitstring": bitstring, "position": position,
        })
    return melody


def _generate_harmony_layers(entanglement, mood, base_notes):
    chord_sets = {
        "calm": [[0,4,7],[5,9,12],[7,11,14]],
        "chaotic": [[0,3,6],[0,4,8],[0,5,9],[0,3,7]],
        "dark": [[0,3,7],[5,8,12],[7,10,14],[2,5,9]],
        "energetic": [[0,4,7],[0,5,9],[0,4,7,11],[7,11,14]],
    }
    sets = chord_sets.get(mood, chord_sets["calm"])
    root = base_notes[0]
    n_layers = min(3, 1 + int(entanglement * 3))
    layers = []
    for i in range(n_layers):
        intervals = sets[i % len(sets)]
        chord_notes = [{"midi": min(127, root+iv), "note_name": _midi_to_name(min(127, root+iv))} for iv in intervals]
        layers.append({"layer": i, "notes": chord_notes, "volume": round(0.30 - i*0.06, 2), "intervals": intervals})
    return layers


def _generate_chord_progression(mood, scale_cfg, entanglement):
    template = CHORD_PROGRESSIONS.get(mood, CHORD_PROGRESSIONS["calm"])
    root = scale_cfg["root"]
    num_repeats = 2 + int(entanglement * 2)
    chords = []
    for repeat in range(num_repeats):
        for idx, intervals in enumerate(template):
            chord_notes = [{"midi": min(127, root+iv), "note_name": _midi_to_name(min(127, root+iv))} for iv in intervals]
            chords.append({
                "position": repeat * len(template) + idx,
                "notes": chord_notes, "intervals": intervals,
                "duration": "2n", "velocity": max(40, 65 - repeat*5),
            })
    return chords


def _generate_rhythm(probabilities, entropy):
    sorted_probs = sorted(probabilities.values(), reverse=True)
    pattern = []
    for i, prob in enumerate(sorted_probs[:16]):
        beat_position = i % 4
        if entropy > 0.70:
            dur = "4n" if beat_position == 0 else ("8n" if prob > 0.10 else "16n")
        elif entropy > 0.40:
            dur = "4n." if beat_position == 0 else ("8n" if prob > 0.10 else "8n.")
        else:
            dur = "2n" if beat_position == 0 else ("4n" if prob > 0.10 else "4n.")
        pattern.append(dur)
    while len(pattern) < 16:
        pattern.append("4n")
    return pattern[:16]


# ══════════════════════════════════════════════════════════════════════════════
# PRIVATE HELPERS – GENRE / VQC MODE
# ══════════════════════════════════════════════════════════════════════════════

def _generate_melody_genre(probabilities, scale_cfg, genre):
    """Genre-aware melody generation with voice-leading rules."""
    notes = scale_cfg["notes"]
    octave_spread = scale_cfg.get("octave_spread", 1)
    sorted_items = sorted(probabilities.items(), key=lambda x: x[1], reverse=True)
    n_notes = min(16, len(sorted_items))
    melody = []
    prev_midi = notes[len(notes)//2]  # Start from middle of range

    # Jazz: allow chromatic passing tones
    allow_passing = genre in ["jazz_swing"]

    for position, (bitstring, prob) in enumerate(sorted_items[:n_notes]):
        clean_bs = bitstring.replace(" ", "")
        bit_val = int(clean_bs, 2)
        note_idx = bit_val % len(notes)
        midi_note = notes[note_idx]

        if octave_spread > 1:
            upper_bits = bit_val >> (len(clean_bs) // 2)
            midi_note = min(127, midi_note + (upper_bits % octave_spread) * 12)

        # Voice leading: prefer stepwise motion
        if position > 0:
            jump = abs(midi_note - prev_midi)
            if jump > 7 and not allow_passing:
                midi_note += -12 if midi_note > prev_midi else 12

        prev_midi = midi_note
        velocity = max(45, min(127, int(45 + prob * 82)))

        melody.append({
            "midi": midi_note, "note_name": _midi_to_name(midi_note),
            "velocity": velocity, "probability": round(prob, 6),
            "bitstring": bitstring, "position": position,
        })
    return melody


def _generate_rhythm_genre(probabilities, entropy, scale_cfg):
    """Genre-specific rhythm generation with swing support."""
    sorted_probs = sorted(probabilities.values(), reverse=True)
    feel = scale_cfg.get("rhythm_feel", "straight")
    pattern = []

    for i, prob in enumerate(sorted_probs[:16]):
        beat_pos = i % 4
        if feel == "swing":
            # Swing: long-short pairs on 8th notes
            dur = "4n" if beat_pos == 0 else ("8n." if i % 2 == 0 else "8n")
        elif feel == "laid_back":
            # Lofi: lots of 8th + some dotted
            dur = "4n." if beat_pos == 0 else ("8n" if prob > 0.1 else "4n")
        elif feel == "sparse":
            # Ambient: very long notes
            dur = "2n" if beat_pos == 0 else ("4n." if prob > 0.1 else "2n")
        else:
            # Straight
            dur = "4n" if beat_pos == 0 else ("8n" if prob > 0.1 else "4n")
        pattern.append(dur)

    while len(pattern) < 16:
        pattern.append("4n")
    return pattern[:16]


def _generate_harmony_genre(entanglement, scale_cfg):
    """Genre-specific chord voicings."""
    chord_templates = scale_cfg.get("chords", [[0,4,7],[5,9,12],[7,11,14]])
    root = scale_cfg["root"]
    n_layers = min(len(chord_templates), 1 + int(entanglement * 3))
    layers = []
    for i in range(n_layers):
        intervals = chord_templates[i % len(chord_templates)]
        chord_notes = [{"midi": min(127, root+iv), "note_name": _midi_to_name(min(127, root+iv))} for iv in intervals]
        layers.append({"layer": i, "notes": chord_notes, "volume": round(0.28 - i*0.05, 2), "intervals": intervals})
    return layers


def _generate_chord_progression_genre(scale_cfg, entanglement):
    """Genre chord progression with proper voicings."""
    chord_templates = scale_cfg.get("chords", [[0,4,7],[5,9,12],[7,11,14],[0,4,7]])
    root = scale_cfg["root"]
    num_repeats = 2 + int(entanglement * 2)
    chords = []
    for repeat in range(num_repeats):
        for idx, intervals in enumerate(chord_templates):
            chord_notes = [{"midi": min(127, root+iv), "note_name": _midi_to_name(min(127, root+iv))} for iv in intervals]
            chords.append({
                "position": repeat * len(chord_templates) + idx,
                "notes": chord_notes, "intervals": intervals,
                "duration": "2n", "velocity": max(40, 65 - repeat*5),
            })
    return chords


# ══════════════════════════════════════════════════════════════════════════════
# SHARED HELPERS
# ══════════════════════════════════════════════════════════════════════════════

def _generate_bassline_from_chords(chords, mood):
    bassline = []
    for chord in chords:
        root_note = chord["notes"][0]["midi"]
        bass_midi = max(24, root_note - 12)
        bassline.append({
            "midi": bass_midi, "note_name": _midi_to_name(bass_midi),
            "velocity": 80, "position": chord["position"], "duration": "2n",
        })
        if mood in ["energetic", "chaotic", "jazz_swing"] and len(chord["notes"]) >= 2:
            fifth = chord["notes"][1]["midi"]
            bassline.append({
                "midi": max(24, fifth - 12), "note_name": _midi_to_name(max(24, fifth - 12)),
                "velocity": 65, "position": chord["position"] + 0.5, "duration": "4n",
            })
    return bassline


def _generate_drum_pattern(mood_or_genre, entropy):
    template = DRUM_PATTERNS.get(mood_or_genre, DRUM_PATTERNS["calm"])
    energy_boost = int(entropy * 20)
    drums = {}
    for drum_type, hits in template.items():
        drums[drum_type] = [
            {"step": step, "velocity": min(127, velocity + energy_boost)}
            for step, velocity in hits
        ]
    return drums


def _generate_arpeggios(chords, entanglement):
    if entanglement < 0.3:
        return []
    arpeggios = []
    for chord in chords[:4]:
        for i, note_dict in enumerate(chord["notes"]):
            arpeggios.append({
                "midi": note_dict["midi"], "note_name": note_dict["note_name"],
                "velocity": 45, "position": chord["position"] + (i * 0.25),
                "duration": "8n",
            })
    return arpeggios


def _generate_dynamics(probabilities):
    probs = list(probabilities.values())
    max_p = max(probs)
    min_p = min(probs)
    avg_p = sum(probs) / len(probs)
    return {
        "peak_velocity": int(50 + max_p * 77),
        "min_velocity": int(40 + min_p * 40),
        "average_velocity": int(50 + avg_p * 60),
        "dynamic_range": round(max_p - min_p, 4),
    }


def _midi_to_name(midi: int) -> str:
    names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    return f"{names[midi % 12]}{(midi // 12) - 1}"
