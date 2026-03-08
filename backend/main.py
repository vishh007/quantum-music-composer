"""
Quantum Music Composer – FastAPI Backend v2
============================================
Endpoints:
  GET  /api/health
  GET  /api/backends
  POST /api/compose          – mood-based composition
  POST /api/compose/vqc      – NEW: genre-aware VQC composition
  POST /api/qsynth/state     – NEW: Bloch sphere statevector (no collapse)
  POST /api/qsynth/collapse  – NEW: Collapse Q-Synth qubit to a note
  GET  /api/history
  GET  /api/composition/{id}
"""

import json
import os
import uuid
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, field_validator
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from music_mapper import map_to_music, map_vqc_to_music, map_phase_to_effects
from quantum_engine import build_circuit, run_circuit, get_q_synth_state, collapse_q_synth, VQCComposer

load_dotenv()

# ── Rate limiter ──────────────────────────────────────────────────────────────
limiter = Limiter(key_func=get_remote_address, default_limits=["200/hour"])

HISTORY_FILE = Path("composition_history.json")
composition_history: List[dict] = []


def _load_history():
    if HISTORY_FILE.exists():
        try:
            with open(HISTORY_FILE) as fh:
                return json.load(fh)
        except (json.JSONDecodeError, IOError):
            return []
    return []


def _persist_history():
    with open(HISTORY_FILE, "w") as fh:
        json.dump(composition_history[-200:], fh, indent=2)


@asynccontextmanager
async def lifespan(app: FastAPI):
    global composition_history
    composition_history = _load_history()
    yield


app = FastAPI(
    title="Quantum Music Composer API v2",
    description="Quantum-powered music generation with Q-Synth and VQC genre support.",
    version="2.0.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

_allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in _allowed_origins],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Accept"],
)


# ── Pydantic schemas ──────────────────────────────────────────────────────────

VALID_MOODS = {"calm", "chaotic", "dark", "energetic"}
VALID_GENRES = {"jazz_swing", "lofi", "classical", "ambient"}


class ComposeRequest(BaseModel):
    mood: str
    use_real_hardware: bool = False
    backend_name: Optional[str] = None
    seed: Optional[int] = None

    @field_validator("mood")
    @classmethod
    def validate_mood(cls, v):
        v = v.lower().strip()
        if v not in VALID_MOODS:
            raise ValueError(f"mood must be one of {sorted(VALID_MOODS)}")
        return v

    @field_validator("seed")
    @classmethod
    def validate_seed(cls, v):
        if v is not None and not (0 <= v <= 2**31):
            raise ValueError("seed must be in [0, 2^31]")
        return v


class VQCComposeRequest(BaseModel):
    genre: str = "lofi"
    seed: Optional[int] = None

    @field_validator("genre")
    @classmethod
    def validate_genre(cls, v):
        v = v.lower().strip()
        if v not in VALID_GENRES:
            raise ValueError(f"genre must be one of {sorted(VALID_GENRES)}")
        return v


class QSynthStateRequest(BaseModel):
    theta: float = 0.0   # [0, π]
    phi: float = 0.0     # [0, 2π]
    lam: float = 0.0     # [0, 2π]

    @field_validator("theta")
    @classmethod
    def validate_theta(cls, v):
        import math
        return max(0.0, min(math.pi, v))

    @field_validator("phi", "lam")
    @classmethod
    def validate_phi_lam(cls, v):
        import math
        return max(0.0, min(2 * math.pi, v))


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/api/health", tags=["system"])
async def health():
    return {
        "status": "ok",
        "version": "2.0.0",
        "ibm_key_configured": bool(os.getenv("IBM_QUANTUM_API_KEY")),
        "features": ["mood_compose", "vqc_genre", "q_synth"],
    }


@app.get("/api/backends", tags=["quantum"])
@limiter.limit("10/minute")
async def list_backends(request: Request):
    token = os.getenv("IBM_QUANTUM_API_KEY")
    if not token:
        return {"backends": [], "simulator_available": True,
                "message": "IBM_QUANTUM_API_KEY not configured — simulator only."}
    try:
        from qiskit_ibm_runtime import QiskitRuntimeService
        service = QiskitRuntimeService(channel="ibm_quantum_platform", token=token)
        backends = service.backends(operational=True, simulator=False)
        return {
            "backends": [{"name": b.name, "n_qubits": b.num_qubits,
                          "pending_jobs": b.status().pending_jobs} for b in backends[:12]],
            "simulator_available": True,
        }
    except Exception as exc:
        return {"backends": [], "simulator_available": True, "error": str(exc)}


@app.post("/api/compose", tags=["quantum"])
@limiter.limit("20/minute")
async def compose(request: Request, body: ComposeRequest):
    """Original mood-based quantum composition."""
    ibm_token = os.getenv("IBM_QUANTUM_API_KEY")
    if body.use_real_hardware and not ibm_token:
        raise HTTPException(status_code=403, detail="IBM_QUANTUM_API_KEY not configured.")

    try:
        qc, config = build_circuit(body.mood, seed=body.seed)
        circuit_diagram = str(qc.draw(output="text", fold=80))
        quantum_result = run_circuit(
            qc, config,
            use_real_hardware=body.use_real_hardware,
            ibm_token=ibm_token,
            backend_name=body.backend_name,
        )
        music = map_to_music(quantum_result, body.mood)
        composition_id = str(uuid.uuid4())[:8].upper()
        backend_used = (
            f"IBM Quantum ({body.backend_name or 'auto-selected'})"
            if body.use_real_hardware else "Qiskit Aer Simulator"
        )
        composition = {
            "composition_id": composition_id,
            "mood": body.mood,
            "quantum_result": quantum_result,
            "music": music,
            "circuit_diagram": circuit_diagram,
            "circuit_depth": qc.depth(),
            "n_qubits": qc.num_qubits,
            "backend_used": backend_used,
            "created_at": datetime.utcnow().isoformat() + "Z",
        }
        composition_history.append(composition)
        _persist_history()
        return composition
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Composition failed: {exc}") from exc


@app.post("/api/compose/vqc", tags=["quantum"])
@limiter.limit("15/minute")
async def compose_vqc(request: Request, body: VQCComposeRequest):
    """
    NEW: Genre-aware VQC composition.
    Uses a parameterized ansatz tuned to the requested musical genre.
    """
    try:
        composer = VQCComposer(genre=body.genre, seed=body.seed)
        quantum_result = composer.compose()
        music = map_vqc_to_music(quantum_result)

        composition_id = str(uuid.uuid4())[:8].upper()
        composition = {
            "composition_id": composition_id,
            "mood": f"vqc_{body.genre}",
            "genre": body.genre,
            "quantum_result": quantum_result,
            "music": music,
            "circuit_diagram": "[VQC Parameterized Ansatz]",
            "circuit_depth": composer.n_layers * 2,
            "n_qubits": composer.n_qubits,
            "backend_used": "Qiskit Aer Simulator (VQC)",
            "created_at": datetime.utcnow().isoformat() + "Z",
        }
        composition_history.append(composition)
        _persist_history()
        return composition
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"VQC composition failed: {exc}") from exc


@app.post("/api/qsynth/state", tags=["q-synth"])
@limiter.limit("60/minute")
async def q_synth_state(request: Request, body: QSynthStateRequest):
    """
    NEW: Return statevector probabilities for live Bloch Sphere UI.
    No measurement – returns quantum state without collapse.
    High rate limit (60/min) to support real-time slider updates.
    """
    try:
        state = get_q_synth_state(theta=body.theta, phi=body.phi, lam=body.lam)
        return state
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Q-Synth state failed: {exc}") from exc


@app.post("/api/qsynth/collapse", tags=["q-synth"])
@limiter.limit("30/minute")
async def q_synth_collapse(request: Request, body: QSynthStateRequest):
    """
    NEW: Collapse the Q-Synth qubit to generate a single musical note.
    Measurement is performed and the wavefunction collapses.
    """
    try:
        result = collapse_q_synth(theta=body.theta, phi=body.phi, lam=body.lam)
        return result
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Q-Synth collapse failed: {exc}") from exc


@app.get("/api/history", tags=["history"])
@limiter.limit("30/minute")
async def get_history(request: Request, limit: int = 20):
    limit = max(1, min(limit, 100))
    recent = list(reversed(composition_history[-limit:]))
    return {
        "compositions": [
            {
                "composition_id": c["composition_id"],
                "mood": c["mood"],
                "genre": c.get("genre"),
                "bpm": c["music"]["bpm"],
                "scale_name": c["music"]["scale_name"],
                "entropy": c["quantum_result"]["normalized_entropy"],
                "n_qubits": c.get("n_qubits", "?"),
                "backend_used": c["backend_used"],
                "created_at": c["created_at"],
            }
            for c in recent
        ],
        "total": len(composition_history),
    }


@app.get("/api/composition/{composition_id}", tags=["history"])
async def get_composition(composition_id: str):
    for comp in reversed(composition_history):
        if comp["composition_id"] == composition_id.upper():
            return comp
    raise HTTPException(status_code=404, detail=f"Composition {composition_id!r} not found.")


@app.get("/api/genres", tags=["quantum"])
async def list_genres():
    """List available VQC genre styles."""
    return {
        "genres": [
            {"id": "jazz_swing", "name": "Jazz Swing", "bpm_range": [100, 140], "description": "Swing rhythm, flat-7 chords, blue notes"},
            {"id": "lofi", "name": "Lo-fi Hip Hop", "bpm_range": [65, 90], "description": "Slow, dusty, minor pentatonic warmth"},
            {"id": "classical", "name": "Classical", "bpm_range": [80, 120], "description": "Structured, harmonic, voice-leading aware"},
            {"id": "ambient", "name": "Ambient", "bpm_range": [50, 75], "description": "Sparse, long tones, high reverb territory"},
        ]
    }
