/**
 * CircuitPanel
 * Displays the quantum circuit ASCII diagram, depth, and qubit count.
 * Also shows a stats row for entropy / entanglement scores.
 */
"use client";

import type { Composition, Mood } from "../lib/types";

interface CircuitPanelProps {
  composition: Composition;
}

const MOOD_COLORS: Record<Mood, string> = {
  calm:     "#38bdf8",
  dark:     "#a78bfa",
  energetic:"#fb923c",
  chaotic:  "#f43f5e",
};

export default function CircuitPanel({ composition }: CircuitPanelProps) {
  const { circuit_diagram, circuit_depth, n_qubits, quantum_result, mood } = composition;
  const color = MOOD_COLORS[mood as Mood];

  const stats = [
    { label: "Qubits",       value: n_qubits,                              unit: "q" },
    { label: "Depth",        value: circuit_depth,                         unit: "gates" },
    { label: "Entropy",      value: (quantum_result.normalized_entropy * 100).toFixed(1), unit: "%" },
    { label: "Entanglement", value: (quantum_result.entanglement_score * 100).toFixed(1), unit: "%" },
    { label: "Shots",        value: quantum_result.total_shots.toLocaleString(), unit: "" },
    { label: "Outcomes",     value: quantum_result.n_unique_outcomes,      unit: "" },
  ];

  return (
    <div className="space-y-4">
      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {stats.map((s) => (
          <div
            key={s.label}
            className="flex flex-col items-center rounded-lg py-2 px-1"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <span
              className="text-base font-bold font-mono"
              style={{ color }}
            >
              {s.value}
              {s.unit && (
                <span className="text-[10px] opacity-60 ml-0.5">{s.unit}</span>
              )}
            </span>
            <span className="text-[9px] uppercase tracking-widest opacity-40 mt-0.5">
              {s.label}
            </span>
          </div>
        ))}
      </div>

      {/* Circuit diagram */}
      <div
        className="rounded-xl overflow-auto"
        style={{
          background: "rgba(0,0,0,0.5)",
          border: `1px solid ${color}22`,
          maxHeight: 260,
        }}
      >
        <div
          className="flex items-center justify-between px-4 py-2 border-b"
          style={{ borderColor: `${color}22` }}
        >
          <span className="text-[10px] uppercase tracking-widest font-mono opacity-50">
            Circuit Diagram
          </span>
          <span
            className="text-[10px] font-mono"
            style={{ color }}
          >
            {n_qubits}q · depth {circuit_depth}
          </span>
        </div>

        <pre
          className="p-4 text-[10px] leading-relaxed overflow-x-auto scrollbar-thin"
          style={{
            fontFamily: "'Courier New', monospace",
            color: `${color}cc`,
            whiteSpace: "pre",
            minWidth: "max-content",
          }}
        >
          {circuit_diagram}
        </pre>
      </div>

      {/* Probability table (top 8) */}
      <div
        className="rounded-xl overflow-hidden"
        style={{
          background: "rgba(0,0,0,0.5)",
          border: `1px solid ${color}22`,
        }}
      >
        <div
          className="flex items-center justify-between px-4 py-2 border-b"
          style={{ borderColor: `${color}22` }}
        >
          <span className="text-[10px] uppercase tracking-widest font-mono opacity-50">
            Top Bitstring Probabilities
          </span>
          <span className="text-[10px] font-mono opacity-40">
            {quantum_result.n_unique_outcomes} unique outcomes
          </span>
        </div>

        <div className="divide-y divide-white/5">
          {Object.entries(quantum_result.probabilities)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 8)
            .map(([bs, prob]) => {
              const pct = prob * 100;
              return (
                <div key={bs} className="flex items-center gap-3 px-4 py-1.5">
                  {/* Bitstring */}
                  <span
                    className="font-mono text-[11px] w-20 shrink-0"
                    style={{ color }}
                  >
                    |{bs}⟩
                  </span>

                  {/* Bar */}
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-white/5">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${pct}%`,
                        background: `linear-gradient(90deg, ${color}cc, ${color}66)`,
                        boxShadow: `0 0 6px ${color}88`,
                      }}
                    />
                  </div>

                  {/* Count + pct */}
                  <span className="font-mono text-[10px] opacity-50 w-24 text-right shrink-0">
                    {quantum_result.counts[bs]}× ({pct.toFixed(1)}%)
                  </span>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
