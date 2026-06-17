"use client";

import { HealthResponse } from "@/lib/api";

interface StatusBadgeProps {
  health: HealthResponse | null;
  loading: boolean;
}

export default function StatusBadge({ health, loading }: StatusBadgeProps) {
  if (loading) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-400" aria-hidden="true" />
        Connecting…
      </span>
    );
  }

  if (!health) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-600">
        <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
        Backend offline
      </span>
    );
  }

  const ok = health.status === "ok" && health.tesseract_available;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium
        ${ok ? "bg-green-50 text-green-700" : "bg-yellow-50 text-yellow-700"}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-green-500" : "bg-yellow-500"}`}
        aria-hidden="true"
      />
      {ok ? "Backend ready" : "Tesseract not found"}
    </span>
  );
}
