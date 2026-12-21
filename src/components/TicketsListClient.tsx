"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  Download,
  PlusCircle,
  Loader2,
  UserPlus,
  RotateCcw,
} from "lucide-react";
import { PriorityBadge, StatusBadge } from "./TicketBadges";
import { useToast } from "./ToastProvider";
import type { SessionPayload } from "@/lib/auth";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  formatDateVE,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/constants";

interface TicketItem {
  id: number;
  codigo: string;
  solicitante_nombre: string;
  dependencia: string;
  contacto: string;
  categoria: string;
  prioridad: TicketPriority;
  asunto: string;
  estado: TicketStatus;
  tecnico_id: number | null;
  tecnico_nombre: string | null;
  created_at: string;
  resolved_at: string | null;
}

interface TechUser {
  id: number;
  nombre: string;
  role: string;
}

export function TicketsListClient({ session }: { session: SessionPayload }) {
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [techs, setTechs] = useState<TechUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [estado, setEstado] = useState("");
  const [prioridad, setPrioridad] = useState("");
  const [tecnicoId, setTecnicoId] = useState("");
  const [dependencia, setDependencia] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [soloMios, setSoloMios] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (estado) params.set("estado", estado);
      if (prioridad) params.set("prioridad", prioridad);
      if (tecnicoId) params.set("tecnicoId", tecnicoId);
      if (dependencia.trim()) params.set("dependencia", dependencia.trim());
      if (desde) params.set("desde", desde);
      if (hasta) params.set("hasta", hasta);
      if (soloMios) params.set("soloMios", "1");

      const res = await fetch(`/api/tickets?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setTickets(data.tickets || []);
      }
    } catch {
      showToast("error", "Error", "No se pudo cargar el listado de tickets.");
    } finally {
      setLoading(false);
    }
  }, [q, estado, prioridad, tecnicoId, dependencia, desde, hasta, soloMios, showToast]);

  useEffect(() => {
    fetch("/api/users")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.users) {
          setTechs(
            data.users.filter(
              (u: TechUser) => u.role === "TECNICO" || u.role === "ADMIN"
            )
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      loadTickets();
    }, 0);
    return () => clearTimeout(t);
  }, [loadTickets]);

  const handleTakeTicket = async (ticketId: number, codigo: string) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tecnico_id: session.userId }),
      });
      if (!res.ok) {
        const d = await res.json();
        showToast("error", "Error", d.error || "No se pudo tomar el caso.");
        return;
      }
      showToast("success", "Caso asignado", `Has tomado el ticket ${codigo}.`);
      loadTickets();
    } catch {
      showToast("error", "Error", "No se pudo conectar con el servidor.");
    }
  };

  const resetFilters = () => {
    setQ("");
    setEstado("");
    setPrioridad("");
    setTecnicoId("");
    setDependencia("");
    setDesde("");
    setHasta("");
    setSoloMios(false);
  };

  const exportExcel = async () => {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (estado) params.set("estado", estado);
      if (prioridad) params.set("prioridad", prioridad);
      if (tecnicoId) params.set("tecnicoId", tecnicoId);
      if (dependencia.trim()) params.set("dependencia", dependencia.trim());
      if (desde) params.set("desde", desde);
      if (hasta) params.set("hasta", hasta);
      if (soloMios) params.set("soloMios", "1");

      const res = await fetch(`/api/tickets/export?${params.toString()}`);
      if (!res.ok) {
        showToast("error", "Error", "No se pudo generar el archivo Excel.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Reporte_Tickets_MPPC_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(
        "success",
        "Exportado a Excel (.xlsx)",
        "El archivo se descargó con formato profesional."
      );
    } catch {
      showToast("error", "Error", "No se pudo descargar el reporte Excel.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Gestión de Tickets
          </h1>
          <p className="text-sm text-slate-600">
            Cola de soporte técnico, asignación y seguimiento de incidencias
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportExcel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-emerald-700" />
            Exportar Excel (.xlsx)
          </button>
          <Link
            href="/nuevo-ticket"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2C59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E4B8F]"
          >
            <PlusCircle className="h-4 w-4" />
            Nuevo Ticket
          </Link>
        </div>
      </div>

      {/* Buscador y barra de filtros */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por código (MPPC-2026...), asunto, solicitante u oficina..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoloMios((v) => !v)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                soloMios
                  ? "border-[#0F2C59] bg-[#0F2C59] text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Mis Casos
            </button>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Filter className="h-3.5 w-3.5" />
              Filtros
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-100"
              title="Limpiar filtros"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Estado
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
              >
                <option value="">Todos</option>
                {TICKET_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Prioridad
              </label>
              <select
                value={prioridad}
                onChange={(e) => setPrioridad(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
              >
                <option value="">Todas</option>
                {TICKET_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Técnico Asignado
              </label>
              <select
                value={tecnicoId}
                onChange={(e) => setTecnicoId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
              >
                <option value="">Todos</option>
                <option value="unassigned">Sin asignar (Cola)</option>
                {techs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Oficina / Dependencia
              </label>
              <input
                type="text"
                value={dependencia}
                onChange={(e) => setDependencia(e.target.value)}
                placeholder="Filtrar oficina..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Desde
                </label>
                <input
                  type="date"
                  value={desde}
                  onChange={(e) => setDesde(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Hasta
                </label>
                <input
                  type="date"
                  value={hasta}
                  onChange={(e) => setHasta(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Lista de tickets */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#0F2C59]" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No se encontraron tickets con los filtros seleccionados.
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-blue-300 transition"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/panel/tickets/${t.id}`}
                      className="font-mono text-sm font-bold text-[#0F2C59] hover:underline"
                    >
                      {t.codigo}
                    </Link>
                    <PriorityBadge priority={t.prioridad} />
                    <StatusBadge status={t.estado} />
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {t.categoria}
                    </span>
                  </div>
                  <Link
                    href={`/panel/tickets/${t.id}`}
                    className="block truncate text-sm font-bold text-slate-900 hover:text-[#0F2C59]"
                  >
                    {t.asunto}
                  </Link>
                  <p className="text-xs text-slate-500">
                    <strong>{t.solicitante_nombre}</strong> • {t.dependencia} •{" "}
                    {formatDateVE(t.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!t.tecnico_id && (
                    <button
                      type="button"
                      onClick={() => handleTakeTicket(t.id, t.codigo)}
                      className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#0F2C59] hover:bg-blue-100"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Tomar caso
                    </button>
                  )}
                  <Link
                    href={`/panel/tickets/${t.id}`}
                    className="inline-flex items-center rounded-xl bg-[#0F2C59] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E4B8F]"
                  >
                    Gestionar
                  </Link>
                </div>
              </div>
              {t.tecnico_nombre && (
                <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                  Especialista asignado:{" "}
                  <strong className="text-slate-700">{t.tecnico_nombre}</strong>
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
