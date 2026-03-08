/**
 * WaveformBackground
 * Full-screen WebGL-less animated canvas background:
 * - Waveform oscillator lines that react to mood colour
 * - Floating quantum particle field
 * - Subtle scanline overlay
 */
"use client";

import { useEffect, useRef } from "react";
import type { Mood } from "../lib/types";

interface WaveformBackgroundProps {
  mood: Mood;
  isActive: boolean;
}

const MOOD_COLORS: Record<Mood, [number, number, number]> = {
  calm:     [56,  189, 248],
  dark:     [167, 139, 250],
  energetic:[251, 146, 60],
  chaotic:  [244, 63,  94],
};

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export default function WaveformBackground({ mood, isActive }: WaveformBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef  = useRef<number>(0);
  const timeRef   = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // Seed particles
    const spawnParticle = (): Particle => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      radius: Math.random() * 1.5 + 0.5,
      alpha: Math.random() * 0.6 + 0.1,
      life: 0,
      maxLife: Math.random() * 400 + 200,
    });

    particlesRef.current = Array.from({ length: 80 }, spawnParticle);

    const draw = () => {
      if (!ctx || !canvas) return;
      const t = (timeRef.current += isActive ? 0.018 : 0.006);
      const [r, g, b] = MOOD_COLORS[mood];

      // Background
      ctx.fillStyle = "rgba(3,7,18,0.92)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const W = canvas.width;
      const H = canvas.height;

      // ── Waveform lines ────────────────────────────────────────────────
      const numLines = 5;
      for (let line = 0; line < numLines; line++) {
        const freq   = 0.004 + line * 0.0015;
        const amp    = isActive ? (40 + line * 15) : (20 + line * 8);
        const yBase  = H * (0.25 + line * 0.12);
        const alpha  = isActive ? (0.18 - line * 0.025) : (0.08 - line * 0.01);
        const speed  = 1 + line * 0.3;

        ctx.beginPath();
        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.lineWidth = isActive ? (2.5 - line * 0.3) : 1;

        for (let x = 0; x <= W; x += 2) {
          const y =
            yBase +
            Math.sin(x * freq + t * speed) * amp +
            Math.sin(x * freq * 2.1 + t * speed * 0.7) * (amp * 0.4);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // ── Particles ─────────────────────────────────────────────────────
      particlesRef.current.forEach((p, i) => {
        p.x += p.vx + (isActive ? Math.sin(t + i) * 0.3 : 0);
        p.y += p.vy;
        p.life++;

        if (p.life > p.maxLife || p.x < 0 || p.x > W || p.y < 0 || p.y > H) {
          particlesRef.current[i] = spawnParticle();
          return;
        }

        const lifeFrac = p.life / p.maxLife;
        const fadeAlpha = p.alpha * (1 - lifeFrac) * (isActive ? 1 : 0.4);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r},${g},${b},${fadeAlpha})`;
        ctx.fill();
      });

      // ── Grid overlay (subtle) ──────────────────────────────────────────
      if (isActive) {
        ctx.strokeStyle = `rgba(${r},${g},${b},0.03)`;
        ctx.lineWidth = 0.5;
        for (let gx = 0; gx < W; gx += 60) {
          ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
        }
        for (let gy = 0; gy < H; gy += 60) {
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
        }
      }

      // ── Radial glow at centre ─────────────────────────────────────────
      if (isActive) {
        const grad = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.4);
        grad.addColorStop(0, `rgba(${r},${g},${b},0.06)`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      frameRef.current = requestAnimationFrame(draw);
    };

    frameRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [mood, isActive]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    />
  );
}
