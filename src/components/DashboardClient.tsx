"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Ticket,
  FolderOpen,
  Clock,
  CheckCircle2,
  Timer,
  Download,
  Printer,
  ArrowRight,
  Loader2,
} from "lucide-react";
import {
  CategoryBarChart,
  StatusDonutChart,
  TechnicianPerformanceChart,
  WeeklyVolumeChart,
  type StatsData,
} from "./DashboardCharts";
import { PriorityBadge, StatusBadge } from "./TicketBadges";
import {
  formatDateVE,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/constants";
import { useToast } from "./ToastProvider";

interface TicketRow {
  id: number;
  codigo: string;
  solicitante_nombre: string;
  dependencia: string;
  contacto: string;
  categoria: string;
  prioridad: TicketPriority;
  asunto: string;
  estado: TicketStatus;
  tecnico_nombre: string | null;
  created_at: string;
  resolved_at: string | null;
}

export function DashboardClient() {
  const { showToast } = useToast();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/stats").then((r) => r.json()),
      fetch("/api/tickets").then((r) => r.json()),
    ])
      .then(([statsRes, ticketsRes]) => {
        if (statsRes?.kpis) setStats(statsRes);
        if (ticketsRes?.tickets) setTickets(ticketsRes.tickets);
      })
      .catch(() => {
        showToast("error", "Error", "No se pudieron cargar las estadísticas.");
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  const exportCsv = () => {
    if (!tickets.length) {
      showToast("info", "Sin datos", "No hay tickets para exportar.");
      return;
    }

    const headers = [
      "Código",
      "Asunto",
      "Solicitante",
      "Dependencia",
      "Contacto",
      "Categoría",
      "Prioridad",
      "Estado",
      "Técnico Asignado",
      "Fecha Registro",
      "Fecha Resolución",
    ];

    const escapeCsv = (v: unknown) => {
      const s = String(v ?? "").replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = tickets.map((t) =>
      [
        t.codigo,
        t.asunto,
        t.solicitante_nombre,
        t.dependencia,
        t.contacto,
        t.categoria,
        t.prioridad,
        t.estado,
        t.tecnico_nombre || "Sin asignar",
        formatDateVE(t.created_at),
        formatDateVE(t.resolved_at),
      ]
        .map(escapeCsv)
        .join(",")
    );

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporte-helpdesk-mppc-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      "success",
      "Reporte CSV generado",
      "El archivo se ha descargado correctamente."
    );
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#0F2C59]" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        No se pudieron cargar los datos del dashboard.
      </div>
    );
  }

  const kpiCards = [
    {
      label: "Total de Tickets",
      value: stats.kpis.total,
      icon: Ticket,
      color: "bg-blue-50 text-[#0F2C59]",
    },
    {
      label: "Tickets Abiertos",
      value: stats.kpis.abiertos,
      icon: FolderOpen,
      color: "bg-sky-50 text-sky-700",
    },
    {
      label: "En Proceso / Espera",
      value: stats.kpis.enProceso,
      icon: Clock,
      color: "bg-amber-50 text-amber-700",
    },
    {
      label: "Resueltos / Cerrados",
      value: stats.kpis.resueltos,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Tiempo Prom. Resolución",
      value: `${stats.kpis.avgResolutionHours} h`,
      icon: Timer,
      color: "bg-indigo-50 text-indigo-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Encabezado de impresión */}
      <div className="hidden print:block border-b-2 border-[#0F2C59] pb-4 mb-5">
        <div className="flex items-center justify-between gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-mppc.png"
            alt="Ministerio del Poder Popular para la Cultura"
            className="h-14 w-auto object-contain"
          />
          <div className="text-right">
            <h1 className="text-lg font-bold text-[#0F2C59]">
              Informe de Gestión — Mesa de Ayuda (OTIC)
            </h1>
            <p className="text-xs text-slate-600">
              Fecha de emisión: {formatDateVE(new Date().toISOString())}
            </p>
          </div>
        </div>
      </div>

      {/* Título y Exportación */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Dashboard de Estadísticas y Reportes
          </h1>
          <p className="text-sm text-slate-600">
            Indicadores de gestión de soporte técnico OTIC — MPPC
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition"
          >
            <Download className="h-4 w-4 text-emerald-700" />
            Exportar CSV / Excel
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F2C59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E4B8F] shadow-sm transition"
          >
            <Printer className="h-4 w-4" />
            Imprimir / Guardar PDF
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {kpi.label}
                </span>
                <div className={`rounded-lg p-2 ${kpi.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Gráficos */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-bold text-slate-900">
            Distribución de Tickets por Estado
          </h2>
          <StatusDonutChart data={stats.charts.byStatus} />
        </div>

        <div className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-bold text-slate-900">
            Tickets por Categoría de Falla
          </h2>
          <CategoryBarChart data={stats.charts.byCategory} />
        </div>

        <div className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-bold text-slate-900">
            Rendimiento por Técnico (Asignados vs. Resueltos)
          </h2>
          <TechnicianPerformanceChart data={stats.charts.byTechnician} />
        </div>

        <div className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-2 text-sm font-bold text-slate-900">
            Volumen de Tickets por Semana
          </h2>
          <WeeklyVolumeChart data={stats.charts.byWeek} />
        </div>
      </div>

      {/* Tickets Recientes */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Últimos Tickets Registrados
          </h2>
          <Link
            href="/panel/tickets"
            className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[#0F2C59] hover:underline"
          >
            Ver todos los tickets
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="pb-2.5 pr-3">Código</th>
                <th className="pb-2.5 pr-3">Asunto</th>
                <th className="pb-2.5 pr-3 hidden md:table-cell">Dependencia</th>
                <th className="pb-2.5 pr-3">Prioridad</th>
                <th className="pb-2.5 pr-3">Estado</th>
                <th className="pb-2.5 hidden sm:table-cell">Técnico</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.slice(0, 6).map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-3 font-mono font-semibold text-[#0F2C59]">
                    <Link
                      href={`/panel/tickets/${t.id}`}
                      className="hover:underline"
                    >
                      {t.codigo}
                    </Link>
                  </td>
                  <td className="py-3 pr-3 font-medium text-slate-900 max-w-[220px] truncate">
                    {t.asunto}
                  </td>
                  <td className="py-3 pr-3 text-slate-600 hidden md:table-cell max-w-[200px] truncate">
                    {t.dependencia}
                  </td>
                  <td className="py-3 pr-3">
                    <PriorityBadge priority={t.prioridad} />
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={t.estado} />
                  </td>
                  <td className="py-3 text-slate-600 hidden sm:table-cell">
                    {t.tecnico_nombre || (
                      <span className="text-slate-400 italic">Sin asignar</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
