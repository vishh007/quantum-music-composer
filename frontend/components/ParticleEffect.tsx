/**
 * ParticleEffect
 * Creates a burst of particles that animate outward when the wavefunction collapses
 */
"use client";

import { useEffect, useState } from "react";
import type { Mood } from "../lib/types";

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface ParticleEffectProps {
  trigger: boolean;
  mood: Mood;
  containerRef: React.RefObject<HTMLDivElement>;
}

const MOOD_COLORS: Record<Mood, string> = {
  calm: "#38bdf8",
  dark: "#a78bfa",
  energetic: "#fb923c",
  chaotic: "#f43f5e",
};

export default function ParticleEffect({
  trigger,
  mood,
  containerRef,
}: ParticleEffectProps) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (!trigger || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const color = MOOD_COLORS[mood];

    // Create 20 particles
    const newParticles: Particle[] = Array.from({ length: 20 }, (_, i) => {
      const angle = (i / 20) * Math.PI * 2;
      const speed = 4 + Math.random() * 3;
      return {
        id: i,
        x: centerX,
        y: centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color,
      };
    });

    setParticles(newParticles);

    // Animate particles
    let frameId: number;
    const animate = () => {
      setParticles((prev) =>
        prev
          .map((p) => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            life: p.life - 0.02,
            vy: p.vy + 0.15, // gravity
          }))
          .filter((p) => p.life > 0)
      );
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      setParticles([]);
    };
  }, [trigger, mood, containerRef]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute w-2 h-2 rounded-full"
          style={{
            left: `${p.x}px`,
            top: `${p.y}px`,
            backgroundColor: p.color,
            opacity: p.life,
            boxShadow: `0 0 8px ${p.color}`,
            transform: "translate(-50%, -50%)",
            zIndex: 50,
          }}
        />
      ))}
    </div>
  );
}
