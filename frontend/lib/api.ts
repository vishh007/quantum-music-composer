/**
 * API Client
 * Communicates with the FastAPI backend.
 * Never touches the IBM API key – that lives server-side only.
 */

import type {
  BackendInfo,
  Composition,
  ComposeRequest,
  HistoryItem,
} from "./types";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ── Generic fetch helper ──────────────────────────────────────────────────────
async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      detail = body.detail ?? detail;
    } catch {
      // ignore parse failure
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}

// ── API functions ─────────────────────────────────────────────────────────────

/** Check backend liveness */
export async function fetchHealth(): Promise<{
  status: string;
  ibm_key_configured: boolean;
}> {
  return apiFetch("/api/health");
}

/** List available IBM Quantum hardware backends */
export async function fetchBackends(): Promise<{
  backends: BackendInfo[];
  simulator_available: boolean;
  message?: string;
  error?: string;
}> {
  return apiFetch("/api/backends");
}

/**
 * Generate a quantum music composition.
 * mood, real_hardware toggle, optional backend name + seed.
 */
export async function compose(req: ComposeRequest): Promise<Composition> {
  return apiFetch<Composition>("/api/compose", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

/** Retrieve recent composition history */
export async function fetchHistory(limit = 20): Promise<{
  compositions: HistoryItem[];
  total: number;
}> {
  return apiFetch(`/api/history?limit=${limit}`);
}

/** Retrieve a single full composition by ID */
export async function fetchComposition(id: string): Promise<Composition> {
  return apiFetch(`/api/composition/${id}`);
}
