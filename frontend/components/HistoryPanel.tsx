/**
 * HistoryPanel
 * Shows recent quantum compositions with mood colour coding and key stats.
 */
"use client";

import type { HistoryItem, Mood } from "../lib/types";
import { MOOD_CONFIGS } from "../lib/types";

interface HistoryPanelProps {
  history: HistoryItem[];
  onSelect?: (id: string) => void;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

export default function HistoryPanel({ history, onSelect }: HistoryPanelProps) {
  if (!history.length) {
    return (
      <div className="flex flex-col items-center justify-center py-12 opacity-30">
        <span className="text-4xl mb-3">📭</span>
        <p className="text-sm font-mono">No compositions yet</p>
        <p className="text-xs opacity-60 mt-1">Run a composition to see history</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {history.map((item) => {
        const cfg = MOOD_CONFIGS[item.mood as Mood];
        if (!cfg) return null;

        return (
          <button
            key={item.composition_id}
            onClick={() => onSelect?.(item.composition_id)}
            className="w-full text-left rounded-xl p-3 transition-all duration-200
                       hover:bg-white/5 focus:outline-none focus-visible:ring-1
                       focus-visible:ring-white/20 group"
            style={{
              background: "rgba(255,255,255,0.02)",
              border: `1px solid ${cfg.color}22`,
            }}
          >
            <div className="flex items-center gap-3">
              {/* Mood emoji */}
              <span className="text-lg shrink-0">{cfg.emoji}</span>

              {/* Main info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: cfg.color }}
                  >
                    {item.mood}
                  </span>
                  <span className="text-[10px] font-mono opacity-30">
                    #{item.composition_id}
                  </span>
                </div>
                <div className="text-[10px] opacity-50 font-mono mt-0.5 truncate">
                  {item.scale_name} · {item.bpm} BPM ·{" "}
                  {(item.entropy * 100).toFixed(0)}% entropy
                </div>
              </div>

              {/* Time + backend */}
              <div className="text-right shrink-0">
                <div className="text-[10px] opacity-40 font-mono">
                  {timeAgo(item.created_at)}
                </div>
                <div
                  className="text-[9px] mt-0.5 rounded px-1 py-0.5 inline-block"
                  style={{
                    background: item.backend_used.includes("Real")
                      ? "rgba(251,191,36,0.15)"
                      : "rgba(255,255,255,0.05)",
                    color: item.backend_used.includes("Real") ? "#fbbf24" : "rgba(255,255,255,0.3)",
                  }}
                >
                  {item.backend_used.includes("Real") ? "⚛ Real HW" : "Simulator"}
                </div>
              </div>
            </div>

            {/* Entropy / entanglement bars */}
            <div className="flex gap-3 mt-2">
              <div className="flex-1">
                <div className="text-[8px] opacity-30 font-mono mb-0.5">ENTROPY</div>
                <div className="h-1 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${item.entropy * 100}%`,
                      background: cfg.color,
                      opacity: 0.7,
                    }}
                  />
                </div>
              </div>
              <div className="flex-1">
                <div className="text-[8px] opacity-30 font-mono mb-0.5">ENTANGLEMENT</div>
                <div className="h-1 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${item.entanglement * 100}%`,
                      background: cfg.color,
                      opacity: 0.5,
                    }}
                  />
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
