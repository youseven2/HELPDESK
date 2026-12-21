"use client";

import React, { useState } from "react";
import { STATUS_STYLES, type TicketStatus } from "@/lib/constants";

export interface StatsData {
  kpis: {
    total: number;
    abiertos: number;
    enProceso: number;
    resueltos: number;
    avgResolutionHours: number;
  };
  charts: {
    byStatus: Array<{ name: TicketStatus; value: number }>;
    byCategory: Array<{ name: string; value: number }>;
    byTechnician: Array<{ name: string; asignados: number; resueltos: number }>;
    byWeek: Array<{ name: string; tickets: number }>;
  };
}

export function StatusDonutChart({
  data,
}: {
  data: Array<{ name: TicketStatus; value: number }>;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const total = data.reduce((acc, d) => acc + d.value, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segments = data.reduce<
    Array<{
      name: TicketStatus;
      value: number;
      color: string;
      dash: number;
      offset: number;
    }>
  >((acc, d) => {
    const prevUsed = acc.reduce((sum, item) => sum + item.dash, 0);
    const pct = total > 0 ? d.value / total : 0;
    const dash = pct * circumference;
    acc.push({
      name: d.name,
      value: d.value,
      color: STATUS_STYLES[d.name]?.colorHex || "#64748b",
      dash,
      offset: -prevUsed,
    });
    return acc;
  }, []);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-around">
      <div className="relative h-44 w-44 shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="22"
          />
          {segments.map(
            (seg) =>
              seg.value > 0 && (
                <circle
                  key={seg.name}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={hovered === seg.name ? "26" : "22"}
                  strokeDasharray={`${seg.dash} ${circumference}`}
                  strokeDashoffset={seg.offset}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHovered(seg.name)}
                  onMouseLeave={() => setHovered(null)}
                />
              )
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-2xl font-bold text-slate-900">
            {hovered
              ? data.find((d) => d.name === hovered)?.value ?? total
              : total}
          </span>
          <span className="text-[11px] font-medium text-slate-500 max-w-[84px] truncate">
            {hovered || "Total Tickets"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs w-full sm:w-auto">
        {data.map((d) => {
          const color = STATUS_STYLES[d.name]?.colorHex || "#64748b";
          const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
          return (
            <div
              key={d.name}
              onMouseEnter={() => setHovered(d.name)}
              onMouseLeave={() => setHovered(null)}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-1 hover:bg-slate-50 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: color }}
                />
                <span className="font-medium text-slate-700">{d.name}</span>
              </div>
              <span className="font-bold text-slate-900">
                {d.value}{" "}
                <span className="font-normal text-slate-400">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CategoryBarChart({
  data,
}: {
  data: Array<{ name: string; value: number }>;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="space-y-3">
      {data.map((item) => {
        const widthPct = Math.round((item.value / max) * 100);
        return (
          <div key={item.name} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">{item.name}</span>
              <span className="font-bold text-slate-900">
                {item.value} {item.value === 1 ? "caso" : "casos"}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#0F2C59] transition-all duration-300"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TechnicianPerformanceChart({
  data,
}: {
  data: Array<{ name: string; asignados: number; resueltos: number }>;
}) {
  const max = Math.max(
    ...data.flatMap((d) => [d.asignados, d.resueltos]),
    1
  );

  if (data.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No hay técnicos registrados aún.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#0F2C59]" />
          <span>Asignados</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
          <span>Resueltos / Cerrados</span>
        </div>
      </div>
      <div className="space-y-3">
        {data.map((tech) => (
          <div key={tech.name} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">{tech.name}</span>
              <span className="text-slate-500">
                {tech.resueltos}/{tech.asignados} resueltos
              </span>
            </div>
            <div className="space-y-1">
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0F2C59]"
                  style={{ width: `${(tech.asignados / max) * 100}%` }}
                />
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600"
                  style={{ width: `${(tech.resueltos / max) * 100}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WeeklyVolumeChart({
  data,
}: {
  data: Array<{ name: string; tickets: number }>;
}) {
  const max = Math.max(...data.map((d) => d.tickets), 1);

  return (
    <div className="flex h-48 items-end justify-around gap-3 pt-4">
      {data.map((d) => {
        const heightPct = Math.max(Math.round((d.tickets / max) * 100), 6);
        return (
          <div
            key={d.name}
            className="flex flex-1 flex-col items-center justify-end h-full gap-2"
          >
            <span className="text-xs font-bold text-[#0F2C59]">
              {d.tickets}
            </span>
            <div className="w-full max-w-[52px] flex-1 flex items-end">
              <div
                className="w-full rounded-t-xl bg-gradient-to-t from-[#0F2C59] to-[#2563EB] transition-all duration-300"
                style={{ height: `${heightPct}%` }}
              />
            </div>
            <span className="text-[11px] font-medium text-slate-600 text-center">
              {d.name}
            </span>
          </div>
        );
      })}
    </div>
  );
}
