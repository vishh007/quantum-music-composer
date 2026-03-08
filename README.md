# 🎵 Quantum Music Composer

Generate music from quantum wavefunction collapse using IBM Qiskit, powered by AI and real quantum computers.

![Quantum Music Composer](https://img.shields.io/badge/Quantum-Music-blue?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge)
![Python](https://img.shields.io/badge/Python-3.11-yellow?style=for-the-badge)
![Qiskit](https://img.shields.io/badge/Qiskit-IBM-purple?style=for-the-badge)

## ✨ Features

### Core Capabilities
- 🎹 **Q-Synth Live Keyboard** - Interactive Bloch Sphere manipulation for real-time synthesis
- 🧠 **VQC Genre AI** - Variational Quantum Circuits trained on Jazz, Lo-fi, Classical, Ambient
- ⚛️ **4 Quantum Moods** - Calm, Dark, Energetic, Chaotic circuit topologies
- 🎸 **8-Instrument Full Band** - Melody, bass, sub-bass, pad, kick, snare, hi-hat, arp
- 🌐 **Real Quantum Hardware** - Optional IBM Quantum Cloud integration (127 qubits)
- 📊 **Visual Feedback** - D3.js probability cloud, Three.js Bloch Sphere, piano roll
- 🎼 **MIDI Export** - Download multi-track compositions
- 📜 **History** - Last 200 compositions with full replay

### Technical Stack
- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Audio**: Tone.js (8 synths: PolySynth, MonoSynth, MembraneSynth, NoiseSynth, MetalSynth, PluckSynth)
- **Visualization**: D3.js, Three.js, Canvas API
- **Backend**: FastAPI, Python 3.11+
- **Quantum**: IBM Qiskit, VQC Ansatz circuits
- **State Management**: React hooks, persistent storage

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm/yarn
- Python 3.11+
- IBM Quantum API key (free at [quantum.ibm.com](https://quantum.ibm.com))

### 1. Clone Repository
```bash
git clone https://github.com/YOUR_USERNAME/quantum-music-composer.git
cd quantum-music-composer
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# Edit .env and add your IBM_QUANTUM_API_KEY
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
# or: yarn install
```

### 4. Run Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
source venv/bin/activate
python main.py
# Runs on http://localhost:8000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
# Runs on http://localhost:3000
```

Visit **http://localhost:3000** 🎵

## 🎹 Q-Synth Usage

1. Click **Q-SYNTH** tab
2. Drag **θ (polar)** and **φ (azimuthal)** sliders to manipulate the Bloch Sphere
3. Click **Play Tone** to hear the uncollapsed quantum state as continuous audio
4. Adjust sliders in real-time to modulate filter frequency and resonance
5. Click **Collapse** to measure and lock the final note

### How It Works
- Sliders send `θ, φ` parameters to `/get_q_synth_state` endpoint
- Backend computes statevector *without measurement*
- Phase data maps to audio parameters (frequency, filter cutoff, resonance Q)
- Tone.js Filter continuously modulates based on quantum state
- "Collapse" button performs measurement and finalizes the note

## 🧠 VQC Genre AI

1. Click **Genre** toggle in mood selector
2. Select style: Jazz Swing, Lo-fi, Classical, or Ambient
3. VQC parameterized circuit generates notes matching the genre

### Genre Characteristics
| Genre | BPM | Style | Circuit Features |
|-------|-----|-------|------------------|
| Jazz Swing | 100-140 | Flat-7 chords, syncopation | 6-qubit Ansatz, swing rhythm gates |
| Lo-fi | 65-90 | Minor pentatonic, laid-back | 4-qubit, minor scale bias |
| Classical | 80-120 | Voice leading, arpeggios | 5-qubit, interval constraints |
| Ambient | 50-75 | Open fifths, reverb | 4-qubit, sparse measurements |

### Training Process
VQC circuits are pre-trained via:
1. Load genre corpus (MIDI datasets)
2. Initialize parameterized Ansatz circuit
3. Classical optimizer (COBYLA) tunes rotation angles
4. Measure circuit → compare output to corpus
5. Update parameters to minimize loss
6. Converge → deploy trained circuit

## 📁 Project Structure

```
quantum-music-composer/
├── backend/
│   ├── main.py                 # FastAPI server
│   ├── quantum_engine.py       # Qiskit circuit builder + VQC
│   ├── music_mapper.py         # Quantum → MIDI mapping
│   ├── requirements.txt
│   └── .env                    # IBM_QUANTUM_API_KEY (gitignored)
├── frontend/
│   ├── app/
│   │   ├── page.tsx           # Main UI
│   │   └── layout.tsx
│   ├── components/
│   │   ├── QuantumVisualizer.tsx   # D3 probability cloud
│   │   ├── PianoRoll.tsx           # Canvas timeline
│   │   ├── MoodSelector.tsx        # Genre/mood picker
│   │   └── QSynth.tsx              # Bloch Sphere interface
│   ├── hooks/
│   │   └── useTonePlayer.ts        # 8-instrument audio engine
│   ├── package.json
│   └── tailwind.config.js
└── README.md
```

## 🎼 Music Mapping Logic

### Mood-Based Circuit Topologies
| Mood | Qubits | Gates | Bass Pattern | Drums |
|------|--------|-------|-------------|-------|
| Calm | 4 | H, RZ, CNOT | Root note every 4 beats | Kick on 1 |
| Dark | 5 | RY, RX, CZ | Walking bass (R-m3-5-8) | Kick 1, snare 3 |
| Energetic | 6 | H, RY, SWAP | Root+5th alternation | Kick 1+3, snare 2+4, 8th hats |
| Chaotic | 6 | Hadamard layers | Chromatic passing tones | Syncopated snare, 16th hats |

### Instrument Roles
1. **Melody** - PolySynth with mood-specific oscillator (sine→triangle→sawtooth→square)
2. **Bass** - MonoSynth with low-pass filter envelope (260-880Hz cutoff by mood)
3. **Sub Bass** - Pure sine wave, one octave below bass, plays on even beats only
4. **Pad/Harmony** - Atmospheric chords through reverb (0.7s-1.4s attack by mood)
5. **Kick** - MembraneSynth on beat 1 (+ beat 3 for energetic/chaotic)
6. **Snare** - NoiseSynth (beat 3 calm, 2+4 dark, syncopated chaotic)
7. **Hi-hat** - MetalSynth (quarter→half→8th→16th notes by mood)
8. **Arp** - PluckSynth (energetic + chaotic only, 16th-note arpeggios)

## 🔒 Security & Privacy

- ✅ **API Key Backend-Only** - `IBM_QUANTUM_API_KEY` never sent to browser
- ✅ **No Data Stored** - Statevectors and measurements are ephemeral
- ✅ **Rate Limited** - 30 requests/minute per IP
- ✅ **CORS Restricted** - Only localhost:3000 allowed in dev
- ✅ **No User Tracking** - Zero analytics or cookies

## 🐛 Troubleshooting

### "The time must be greater than or equal to the last scheduled time"
- **Cause**: Tone.js scheduling events out of order
- **Fix**: Already patched in `useTonePlayer.ts` with 7 explicit `sort()` calls

### "Synth was already disposed"
- **Cause**: Race condition between transport and disposal
- **Fix**: `isDisposed` ref flag + proper cleanup sequence in `fullStop()`

### Backend crashes on quantum circuit
- **Cause**: Invalid `IBM_QUANTUM_API_KEY` or network timeout
- **Fix**: Verify key at [quantum.ibm.com](https://quantum.ibm.com), check firewall

### No audio output
- **Cause**: Browser autoplay policy or Tone.js not started
- **Fix**: Click "Generate" button to trigger user interaction → starts Tone.js context

## 🤝 Contributing

Contributions welcome! Areas for improvement:
- [ ] Add more VQC genre training datasets
- [ ] Implement rhythm quantization options
- [ ] Export to DAW formats (Ableton, FL Studio)
- [ ] Real-time collaboration mode
- [ ] Custom circuit editor UI

## 📄 License

MIT License - feel free to use for commercial or personal projects.

## 🙏 Acknowledgments

- **IBM Quantum** - Qiskit framework and quantum computing access
- **Tone.js** - Web Audio synthesis library
- **Anthropic Claude** - Development assistance and architecture design

---

**Made with ⚛️ quantum randomness and 🎵 love for music**
