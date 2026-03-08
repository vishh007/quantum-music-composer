/**
 * ProbabilityCloud
 * Renders an animated D3 bubble/force-directed graph of quantum measurement
 * probabilities. Each bubble = one bitstring outcome; size ∝ probability.
 */
"use client";

import * as d3 from "d3";
import { useEffect, useRef } from "react";
import type { Mood, QuantumResult } from "../lib/types";

interface ProbabilityCloudProps {
  quantumResult: QuantumResult;
  mood: Mood;
  width?: number;
  height?: number;
  interactive?: boolean;
}

const MOOD_COLORS: Record<Mood, string> = {
  calm:     "#38bdf8",
  dark:     "#a78bfa",
  energetic:"#fb923c",
  chaotic:  "#f43f5e",
};

interface BubbleNode extends d3.SimulationNodeDatum {
  id: string;
  bitstring: string;
  probability: number;
  count: number;
  radius: number;
}

export default function ProbabilityCloud({
  quantumResult,
  mood,
  width = 520,
  height = 360,
  interactive = true,
}: ProbabilityCloudProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const color = MOOD_COLORS[mood];
  const mousePos = useRef({ x: 0, y: 0 });

  // Track mouse position for interactive 3D effect
  useEffect(() => {
    if (!interactive || !containerRef.current) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        mousePos.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        };
      }
    };

    containerRef.current.addEventListener("mousemove", handleMouseMove);
    return () => {
      containerRef.current?.removeEventListener("mousemove", handleMouseMove);
    };
  }, [interactive]);

  useEffect(() => {
    if (!svgRef.current) return;

    const { probabilities, counts } = quantumResult;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    // ── Nodes ────────────────────────────────────────────────────────────
    const maxP = Math.max(...Object.values(probabilities));
    const radiusScale = d3.scaleSqrt().domain([0, maxP]).range([6, 48]);

    const nodes: BubbleNode[] = Object.entries(probabilities)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 32)               // cap at 32 bubbles for readability
      .map(([bs, prob]) => ({
        id: bs,
        bitstring: bs,
        probability: prob,
        count: counts[bs] ?? 0,
        radius: radiusScale(prob),
        x: width / 2 + (Math.random() - 0.5) * 100,
        y: height / 2 + (Math.random() - 0.5) * 100,
      }));

    // ── SVG defs (glow filter) ─────────────────────────────────────────
    const defs = svg.append("defs");
    const filter = defs.append("filter").attr("id", "glow-cloud");
    filter.append("feGaussianBlur")
      .attr("stdDeviation", "3")
      .attr("result", "coloredBlur");
    const merge = filter.append("feMerge");
    merge.append("feMergeNode").attr("in", "coloredBlur");
    merge.append("feMergeNode").attr("in", "SourceGraphic");

    // Gradient for bubbles
    const makeGradient = (id: string, alpha: number) => {
      const g = defs.append("radialGradient")
        .attr("id", id)
        .attr("cx", "35%").attr("cy", "35%").attr("r", "65%");
      g.append("stop").attr("offset", "0%")
        .attr("stop-color", color).attr("stop-opacity", alpha * 0.9);
      g.append("stop").attr("offset", "100%")
        .attr("stop-color", color).attr("stop-opacity", alpha * 0.2);
      return `url(#${id})`;
    };

    // ── Force simulation ───────────────────────────────────────────────
    const simulation = d3.forceSimulation<BubbleNode>(nodes)
      .force("charge", d3.forceManyBody().strength(5))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force(
        "collision",
        d3.forceCollide<BubbleNode>().radius((d) => d.radius + 3)
      )
      .force("x", d3.forceX(width / 2).strength(0.04))
      .force("y", d3.forceY(height / 2).strength(0.04));

    // ── Bubble groups ──────────────────────────────────────────────────
    const node = svg
      .append("g")
      .selectAll<SVGGElement, BubbleNode>("g")
      .data(nodes)
      .join("g")
      .attr("class", "bubble-node")
      .style("cursor", "pointer");

    // Outer glow ring
    node.append("circle")
      .attr("r", (d) => d.radius + 4)
      .attr("fill", "none")
      .attr("stroke", color)
      .attr("stroke-width", 1)
      .attr("stroke-opacity", (d) => d.probability * 0.5)
      .attr("filter", "url(#glow-cloud)");

    // Main bubble
    node.append("circle")
      .attr("r", (d) => d.radius)
      .attr("data-original-r", (d) => d.radius)
      .attr("fill", (_d, i) => makeGradient(`grad-${i}`, _d.probability / maxP))
      .attr("stroke", color)
      .attr("stroke-width", 1.5)
      .attr("stroke-opacity", 0.6)
      .style("filter", (d) => `drop-shadow(0 0 ${d.radius * 0.25}px ${color}66)`);

    // Add pulsing animation to larger bubbles
    node.filter((d) => d.radius > 20)
      .append("circle")
      .attr("r", (d) => d.radius + 2)
      .attr("fill", "none")
      .attr("stroke", color)
      .attr("stroke-width", 0.5)
      .attr("stroke-opacity", 0.5)
      .style("animation", `pulse-ring 2s infinite linear`);

    // Bitstring label (only for larger bubbles)
    node.filter((d) => d.radius > 18)
      .append("text")
      .text((d) => d.bitstring)
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "middle")
      .attr("fill", "white")
      .attr("font-size", (d) => Math.max(7, d.radius * 0.3))
      .attr("font-family", "monospace")
      .attr("opacity", 0.85)
      .style("pointer-events", "none");

    // Probability label
    node.filter((d) => d.radius > 12)
      .append("text")
      .text((d) => `${(d.probability * 100).toFixed(1)}%`)
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "middle")
      .attr("dy", (d) => d.radius > 18 ? "1.1em" : "0")
      .attr("fill", "rgba(255,255,255,0.6)")
      .attr("font-size", (d) => Math.max(6, d.radius * 0.25))
      .attr("font-family", "monospace")
      .style("pointer-events", "none");

    // ── Tooltip ────────────────────────────────────────────────────────
    const tooltip = d3.select("body")
      .append("div")
      .attr("class", "qmc-tooltip")
      .style("position", "fixed")
      .style("background", "rgba(0,0,0,0.85)")
      .style("border", `1px solid ${color}`)
      .style("border-radius", "8px")
      .style("padding", "8px 12px")
      .style("font-family", "monospace")
      .style("font-size", "12px")
      .style("color", "white")
      .style("pointer-events", "none")
      .style("opacity", "0")
      .style("z-index", "9999")
      .style("transition", "opacity 0.15s");

    node
      .on("mouseover", (event, d) => {
        // Highlight hovered bubble
        d3.select(event.currentTarget)
          .selectAll("circle")
          .transition()
          .duration(200)
          .attr("r", function (this: SVGCircleElement) {
            const r = parseFloat(this.getAttribute("r") || "0");
            return r * 1.3;
          })
          .attr("stroke-width", 2.5)
          .attr("stroke-opacity", 1);

        // Fade other nodes
        node.filter((node) => node.id !== d.id)
          .transition()
          .duration(200)
          .style("opacity", 0.3);

        tooltip
          .html(`
            <div style="color:${color};font-weight:bold;margin-bottom:4px">${d.bitstring}</div>
            <div>Probability: <b>${(d.probability * 100).toFixed(2)}%</b></div>
            <div>Count: <b>${d.count}</b></div>
          `)
          .style("opacity", "1");
      })
      .on("mousemove", (event) => {
        tooltip
          .style("left", `${event.clientX + 14}px`)
          .style("top", `${event.clientY - 28}px`);
      })
      .on("mouseout", () => {
        // Reset all bubbles
        node.selectAll("circle")
          .transition()
          .duration(200)
          .attr("r", function (this: SVGCircleElement, d: BubbleNode) {
            const originalR = parseFloat(this.getAttribute("data-original-r") || "0");
            return originalR || d.radius;
          })
          .attr("stroke-opacity", 0.6)
          .attr("stroke-width", 1.5);

        node.style("opacity", 1);
        tooltip.style("opacity", "0");
      });

    // ── Tick ──────────────────────────────────────────────────────────
    simulation.on("tick", () => {
      node.attr("transform", (d) => {
        d.x = Math.max(d.radius + 4, Math.min(width - d.radius - 4, d.x ?? width / 2));
        d.y = Math.max(d.radius + 4, Math.min(height - d.radius - 4, d.y ?? height / 2));
        return `translate(${d.x},${d.y})`;
      });
    });

    // ── Entrance animation ────────────────────────────────────────────
    node.selectAll("circle")
      .attr("r", 0)
      .transition()
      .duration(600)
      .delay((_d, i) => i * 30)
      .ease(d3.easeBackOut.overshoot(1.2))
      .attr("r", function (this: SVGCircleElement, d: BubbleNode) {
        return parseFloat(this.getAttribute("r") || "0") || d.radius;
      });

    return () => {
      simulation.stop();
      d3.selectAll(".qmc-tooltip").remove();
    };
  }, [quantumResult, mood, color, width, height, interactive]);

  return (
    <div 
      ref={containerRef}
      className="w-full overflow-hidden rounded-xl"
      style={{
        perspective: interactive ? "1000px" : "none",
      }}
    >
      <style>{`
        @keyframes pulse-ring {
          0% {
            r: var(--bubble-r);
            stroke-opacity: 0.6;
          }
          50% {
            r: calc(var(--bubble-r) + 4px);
            stroke-opacity: 0.2;
          }
          100% {
            r: var(--bubble-r);
            stroke-opacity: 0.6;
          }
        }
      `}</style>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        style={{ background: "transparent" }}
        aria-label="Quantum probability distribution"
      />
    </div>
  );
}
