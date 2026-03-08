"""
Quantum Circuit Engine - ENHANCED v2
=====================================
New features:
  • get_q_synth_state()  – returns statevector for live Bloch Sphere UI
  • VQCComposer          – parameterized ansatz circuits for genre-aware music

Original mood→circuit mapping preserved:
  calm      → low entropy, small Ry rotations, no entanglement
  chaotic   → random rotations, deep CNOT entanglement layers
  dark      → RZ + minor-scale-angle spacing, partial entanglement
  energetic → high-amplitude Rx/Ry, cross-qubit entanglement
"""

import math
import numpy as np
from typing import Dict, List, Optional, Tuple

from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister
from qiskit.circuit import ParameterVector
from qiskit_aer import AerSimulator


# ── Mood configuration ───────────────────────────────────────────────────────
MOOD_CONFIG: Dict[str, dict] = {
    "calm": {
        "n_qubits": 4, "shots": 1024,
        "rotation_scale": 0.2, "entanglement_depth": 0,
        "description": "Low entropy, gentle superposition",
    },
    "chaotic": {
        "n_qubits": 6, "shots": 2048,
        "rotation_scale": 1.0, "entanglement_depth": 3,
        "description": "Maximum entropy, random rotations, heavy entanglement",
    },
    "dark": {
        "n_qubits": 5, "shots": 1024,
        "rotation_scale": 0.55, "entanglement_depth": 2,
        "description": "Minor-scale angle spacing, partial entanglement",
    },
    "energetic": {
        "n_qubits": 5, "shots": 2048,
        "rotation_scale": 0.80, "entanglement_depth": 2,
        "description": "High-amplitude oscillations, cross-qubit entanglement",
    },
}

# ── VQC Genre configurations ─────────────────────────────────────────────────
VQC_GENRE_PARAMS: Dict[str, dict] = {
    "jazz_swing": {
        "n_qubits": 5,
        "n_layers": 3,
        "shots": 1024,
        "theta_bias": [0.3, 0.7, 0.5, 0.2, 0.8],   # per-qubit biases
        "entangle_pattern": "circular",
        "description": "Swing rhythm, flat-7 chords, blue notes",
        "bpm_range": (100, 140),
        "scale_hint": "blues",
    },
    "lofi": {
        "n_qubits": 4,
        "n_layers": 2,
        "shots": 1024,
        "theta_bias": [0.15, 0.35, 0.25, 0.45],
        "entangle_pattern": "linear",
        "description": "Slow, dusty, minor pentatonic warmth",
        "bpm_range": (65, 90),
        "scale_hint": "minor_pentatonic",
    },
    "classical": {
        "n_qubits": 6,
        "n_layers": 4,
        "shots": 2048,
        "theta_bias": [0.1, 0.4, 0.6, 0.3, 0.7, 0.2],
        "entangle_pattern": "full",
        "description": "Structured, harmonic, voice-leading aware",
        "bpm_range": (80, 120),
        "scale_hint": "major",
    },
    "ambient": {
        "n_qubits": 4,
        "n_layers": 2,
        "shots": 512,
        "theta_bias": [0.05, 0.1, 0.08, 0.12],
        "entangle_pattern": "linear",
        "description": "Sparse, long tones, high reverb territory",
        "bpm_range": (50, 75),
        "scale_hint": "major_pentatonic",
    },
}


# ══════════════════════════════════════════════════════════════════════════════
# ORIGINAL MOOD-BASED CIRCUITS
# ══════════════════════════════════════════════════════════════════════════════

def build_circuit(mood: str, seed: int | None = None) -> Tuple[QuantumCircuit, dict]:
    """Build a mood-conditioned quantum circuit."""
    if seed is not None:
        np.random.seed(seed)

    mood = mood.lower()
    config = MOOD_CONFIG.get(mood, MOOD_CONFIG["calm"])
    n = config["n_qubits"]
    scale = config["rotation_scale"] * math.pi

    qr = QuantumRegister(n, "q")
    cr = ClassicalRegister(n, "c")
    qc = QuantumCircuit(qr, cr)

    for i in range(n):
        qc.h(i)

    if mood == "calm":
        _apply_calm(qc, n, scale)
    elif mood == "chaotic":
        _apply_chaotic(qc, n, scale, config["entanglement_depth"])
    elif mood == "dark":
        _apply_dark(qc, n, scale)
    elif mood == "energetic":
        _apply_energetic(qc, n, scale)

    qc.measure(qr, cr)
    return qc, config


def _apply_calm(qc, n, scale):
    for i in range(n):
        qc.ry(np.random.uniform(0.05 * scale, scale), i)


def _apply_chaotic(qc, n, scale, depth):
    for i in range(n):
        qc.rx(np.random.uniform(0, 2 * scale), i)
        qc.rz(np.random.uniform(0, 2 * scale), i)
    for _ in range(depth):
        for i in range(0, n - 1, 2):
            qc.cx(i, i + 1)
        for i in range(1, n - 1, 2):
            qc.cx(i, i + 1)
        for i in range(n):
            qc.ry(np.random.uniform(0, scale), i)


def _apply_dark(qc, n, scale):
    minor_fractions = [0, 1/6, 2/6, 3/6, 4/6, 5/6]
    for i in range(n):
        frac = minor_fractions[i % len(minor_fractions)]
        qc.ry(frac * math.pi * scale, i)
        qc.rz(math.pi / 4 + np.random.uniform(-0.1, 0.1), i)
    for i in range(0, n - 1, 2):
        qc.cx(i, i + 1)
    for i in range(n):
        qc.rz(np.random.uniform(0, scale / 2), i)


def _apply_energetic(qc, n, scale):
    for i in range(n):
        qc.ry(np.random.uniform(scale * 0.5, scale), i)
        qc.rx(np.random.uniform(0, scale * 0.4), i)
    for i in range(n):
        target = (i + 2) % n
        if target != i:
            qc.cx(i, target)
    for i in range(n):
        qc.ry(np.random.uniform(scale * 0.3, scale * 0.85), i)


# ══════════════════════════════════════════════════════════════════════════════
# Q-SYNTH: LIVE BLOCH SPHERE STATE
# ══════════════════════════════════════════════════════════════════════════════

def get_q_synth_state(theta: float, phi: float, lam: float = 0.0) -> dict:
    """
    Build a single-qubit U-gate circuit and return statevector probabilities
    WITHOUT collapsing (no measurement). Used for live Bloch Sphere UI.

    Args:
        theta: polar angle [0, π]
        phi:   azimuthal angle [0, 2π]
        lam:   phase angle [0, 2π]

    Returns dict with:
        - amplitudes: [|α|², |β|²]
        - bloch_vector: [x, y, z]
        - phase_data: complex phase info for audio filter mapping
        - suggested_freq_hz: audio frequency suggestion (200-2000 Hz)
        - suggested_filter_cutoff: filter cutoff (200-8000 Hz)
    """
    from qiskit.quantum_info import Statevector

    qc = QuantumCircuit(1)
    qc.u(theta, phi, lam, 0)   # U gate: full single-qubit rotation

    sv = Statevector(qc)
    amps = sv.data  # complex amplitudes [α, β]

    # Bloch sphere coordinates
    bx = float(2 * np.real(amps[0] * np.conj(amps[1])))
    by = float(2 * np.imag(amps[0] * np.conj(amps[1])))
    bz = float(np.abs(amps[0])**2 - np.abs(amps[1])**2)

    p0 = float(np.abs(amps[0])**2)   # probability |0⟩
    p1 = float(np.abs(amps[1])**2)   # probability |1⟩

    # Map to audio parameters
    # theta (0→π) maps to frequency (200→2000 Hz, log scale)
    freq_hz = 200.0 * (10 ** (np.log10(10) * (theta / math.pi)))
    # phi (0→2π) maps filter cutoff (200→8000 Hz)
    filter_cutoff = 200.0 + (phi / (2 * math.pi)) * 7800.0
    # bz maps to resonance (0.5→15)
    resonance = 0.5 + ((bz + 1) / 2) * 14.5

    return {
        "amplitudes": {"p0": round(p0, 6), "p1": round(p1, 6)},
        "bloch_vector": {"x": round(bx, 6), "y": round(by, 6), "z": round(bz, 6)},
        "phase_data": {
            "alpha_phase": float(np.angle(amps[0])),
            "beta_phase": float(np.angle(amps[1])),
            "relative_phase": float(np.angle(amps[1]) - np.angle(amps[0])),
        },
        "audio_params": {
            "suggested_freq_hz": round(freq_hz, 2),
            "suggested_filter_cutoff": round(filter_cutoff, 2),
            "suggested_resonance": round(resonance, 3),
            "amplitude_mod": round(p1, 4),   # tremolo depth
        },
        "theta": round(theta, 4),
        "phi": round(phi, 4),
        "lambda": round(lam, 4),
    }


def collapse_q_synth(theta: float, phi: float, lam: float = 0.0) -> dict:
    """
    Measure the Q-Synth qubit to collapse the state into a definite note.
    Returns the note selection + quantum result metadata.
    """
    qc = QuantumCircuit(1, 1)
    qc.u(theta, phi, lam, 0)
    qc.measure(0, 0)

    sim = AerSimulator()
    job = sim.run(qc, shots=256)
    counts = job.result().get_counts()

    p1 = counts.get("1", 0) / 256
    p0 = counts.get("0", 0) / 256

    # Map to note: theta determines octave, phi determines note in scale
    octave = 4 + int(theta / math.pi * 2)      # octave 4–6
    note_idx = int((phi / (2 * math.pi)) * 12) % 12  # 0–11 semitones

    midi_note = 60 + (octave - 4) * 12 + note_idx
    midi_note = max(48, min(84, midi_note))

    return {
        "collapsed": True,
        "midi_note": midi_note,
        "note_name": _midi_to_name(midi_note),
        "p0": round(p0, 4),
        "p1": round(p1, 4),
        "octave": octave,
    }


# ══════════════════════════════════════════════════════════════════════════════
# VQC COMPOSER – GENRE-AWARE PARAMETERIZED CIRCUITS
# ══════════════════════════════════════════════════════════════════════════════

class VQCComposer:
    """
    Variational Quantum Circuit composer that generates note sequences
    using a parameterized ansatz circuit. Genre styles adjust the
    circuit's parameters to produce characteristic musical patterns.
    """

    def __init__(self, genre: str = "lofi", seed: Optional[int] = None):
        self.genre = genre.lower()
        self.config = VQC_GENRE_PARAMS.get(self.genre, VQC_GENRE_PARAMS["lofi"])
        self.n_qubits = self.config["n_qubits"]
        self.n_layers = self.config["n_layers"]
        self.rng = np.random.default_rng(seed)

    def build_ansatz(self, params: np.ndarray) -> QuantumCircuit:
        """
        Hardware-efficient ansatz: Ry(θ) layers + entanglement pattern.
        params shape: (n_layers, n_qubits)
        """
        n = self.n_qubits
        qc = QuantumCircuit(n, n)

        # Initial superposition
        for i in range(n):
            qc.h(i)

        # Parameterized layers
        for layer in range(self.n_layers):
            # Rotation layer
            for qubit in range(n):
                angle = float(params[layer][qubit])
                qc.ry(angle, qubit)
                if layer > 0:
                    qc.rz(angle * 0.5, qubit)

            # Entanglement layer
            pattern = self.config["entangle_pattern"]
            if pattern == "linear":
                for i in range(n - 1):
                    qc.cx(i, i + 1)
            elif pattern == "circular":
                for i in range(n - 1):
                    qc.cx(i, i + 1)
                qc.cx(n - 1, 0)
            elif pattern == "full":
                for i in range(n):
                    for j in range(i + 1, min(i + 3, n)):
                        qc.cx(i, j)

        qc.measure(range(n), range(n))
        return qc

    def _genre_params(self) -> np.ndarray:
        """
        Generate genre-characteristic circuit parameters.
        Bias angles toward the genre's musical DNA.
        """
        biases = np.array(self.config["theta_bias"])
        n = self.n_qubits
        layers = self.n_layers

        # Pad/truncate biases to match n_qubits
        if len(biases) < n:
            biases = np.tile(biases, (n // len(biases) + 1))[:n]
        else:
            biases = biases[:n]

        params = np.zeros((layers, n))
        for layer in range(layers):
            noise = self.rng.uniform(-0.15, 0.15, n)
            # Each layer evolves the biases slightly
            layer_scale = 1.0 + layer * 0.3
            params[layer] = np.clip(
                (biases * layer_scale + noise) * math.pi,
                0, 2 * math.pi
            )

        return params

    def compose(self) -> dict:
        """
        Run the VQC and return quantum result + genre metadata.
        """
        params = self._genre_params()
        qc = self.build_ansatz(params)

        sim = AerSimulator()
        shots = self.config["shots"]
        job = sim.run(qc, shots=shots)
        counts = job.result().get_counts()

        quantum_result = _process_counts(counts, shots)
        quantum_result["genre"] = self.genre
        quantum_result["scale_hint"] = self.config["scale_hint"]
        quantum_result["bpm_range"] = self.config["bpm_range"]
        quantum_result["vqc_params"] = params.tolist()

        return quantum_result


# ══════════════════════════════════════════════════════════════════════════════
# CIRCUIT EXECUTION
# ══════════════════════════════════════════════════════════════════════════════

def run_circuit(
    qc: QuantumCircuit,
    config: dict,
    use_real_hardware: bool = False,
    ibm_token: str | None = None,
    backend_name: str | None = None,
) -> dict:
    """Execute the circuit and return processed result dict."""
    shots = config["shots"]
    if use_real_hardware and ibm_token:
        return _run_on_ibm(qc, shots, ibm_token, backend_name)
    return _run_on_simulator(qc, shots)


def _run_on_simulator(qc: QuantumCircuit, shots: int) -> dict:
    sim = AerSimulator()
    job = sim.run(qc, shots=shots)
    counts = job.result().get_counts()
    return _process_counts(counts, shots)


def _run_on_ibm(qc, shots, token, backend_name):
    try:
        from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2 as Sampler
        from qiskit.transpiler.preset_passmanagers import generate_preset_pass_manager

        service = QiskitRuntimeService(channel="ibm_quantum_platform", token=token)
        backend = (
            service.backend(backend_name)
            if backend_name
            else service.least_busy(operational=True, simulator=False, min_num_qubits=qc.num_qubits)
        )
        pm = generate_preset_pass_manager(backend=backend, optimization_level=1)
        isa_circuit = pm.run(qc)
        sampler = Sampler(backend)
        job = sampler.run([isa_circuit], shots=shots)
        result = job.result()
        counts_dict = result[0].data.c.get_counts()
        return _process_counts(counts_dict, shots)
    except Exception as exc:
        raise RuntimeError(f"IBM Quantum execution failed: {exc}") from exc


# ══════════════════════════════════════════════════════════════════════════════
# RESULT PROCESSING (shared)
# ══════════════════════════════════════════════════════════════════════════════

def _process_counts(counts: dict, shots: int) -> dict:
    total = sum(counts.values())
    probabilities = {k: round(v / total, 6) for k, v in counts.items()}
    probs = list(probabilities.values())
    entropy_bits = -sum(p * math.log2(p) for p in probs if p > 0)
    max_entropy = math.log2(total) if total > 1 else 1.0
    normalised_entropy = min(entropy_bits / max_entropy, 1.0)
    entanglement_score = _estimate_entanglement(counts, total)

    return {
        "counts": counts,
        "probabilities": probabilities,
        "entropy": round(entropy_bits, 4),
        "normalized_entropy": round(normalised_entropy, 4),
        "entanglement_score": round(entanglement_score, 4),
        "total_shots": shots,
        "n_unique_outcomes": len(counts),
    }


def _estimate_entanglement(counts: dict, total: int) -> float:
    bitstrings = list(counts.keys())
    if not bitstrings or len(bitstrings[0]) < 2:
        return 0.0
    n = len(bitstrings[0])
    mutual_info_vals = []
    for i in range(n - 1):
        for j in range(i + 1, n):
            joint: Dict[Tuple[int, int], float] = {(0,0):0.,(0,1):0.,(1,0):0.,(1,1):0.}
            for bs, cnt in counts.items():
                bi = int(bs[-(i+1)])
                bj = int(bs[-(j+1)])
                joint[(bi, bj)] += cnt / total
            p_i = [joint[(0,0)] + joint[(0,1)], joint[(1,0)] + joint[(1,1)]]
            p_j = [joint[(0,0)] + joint[(1,0)], joint[(0,1)] + joint[(1,1)]]
            mi = 0.0
            for bi in range(2):
                for bj in range(2):
                    pij = joint[(bi, bj)]
                    pi, pj = p_i[bi], p_j[bj]
                    if pij > 0 and pi > 0 and pj > 0:
                        mi += pij * math.log2(pij / (pi * pj))
            mutual_info_vals.append(mi)
    avg_mi = sum(mutual_info_vals) / len(mutual_info_vals) if mutual_info_vals else 0.0
    return round(min(avg_mi, 1.0), 4)


def _midi_to_name(midi: int) -> str:
    names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    return f"{names[midi % 12]}{(midi // 12) - 1}"
