"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Loader2,
  Clock,
  UserCheck,
  Building2,
  Wrench,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PriorityBadge, StatusBadge } from "@/components/TicketBadges";
import type { SessionPayload } from "@/lib/auth";
import {
  TICKET_STATUSES,
  formatDateVE,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/constants";

interface TrackedTicket {
  id: number;
  codigo: string;
  solicitante_nombre: string;
  dependencia: string;
  contacto: string;
  categoria: string;
  prioridad: TicketPriority;
  asunto: string;
  descripcion: string;
  adjunto_url: string | null;
  estado: TicketStatus;
  tecnico_nombre: string | null;
  solucion_tecnica: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

interface PublicLog {
  id: number;
  autor_nombre: string;
  autor_rol: string;
  accion: string;
  detalle: string;
  created_at: string;
}

function ConsultarContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("codigo") || "";

  const [user, setUser] = useState<SessionPayload | null>(null);
  const [codigo, setCodigo] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<TrackedTicket | null>(null);
  const [logs, setLogs] = useState<PublicLog[]>([]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser({
            userId: data.user.id,
            username: data.user.username,
            email: data.user.email,
            nombre: data.user.nombre,
            role: data.user.role,
            exp: 0,
          });
        }
      })
      .catch(() => {});
  }, []);

  const searchTicket = useCallback(async (codeToFind: string) => {
    const clean = codeToFind.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setTicket(null);
    setLogs([]);

    try {
      const res = await fetch(
        `/api/tickets/track/${encodeURIComponent(clean)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ticket no encontrado.");
        return;
      }
      setTicket(data.ticket);
      setLogs(data.logs || []);
    } catch {
      setError("Error de conexión al consultar el ticket.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialCode) return;
    const t = setTimeout(() => {
      searchTicket(initialCode);
    }, 0);
    return () => clearTimeout(t);
  }, [initialCode, searchTicket]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    searchTicket(codigo);
  };

  const currentStepIndex = ticket
    ? TICKET_STATUSES.indexOf(ticket.estado)
    : -1;

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Consultar Estado de Ticket
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ingrese el código correlativo asignado a su solicitud (ej.{" "}
            <span className="font-mono font-semibold text-[#0F2C59]">
              MPPC-2026-0001
            </span>
            ).
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row"
        >
          <input
            type="text"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Código del ticket (ej: MPPC-2026-0001)"
            required
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-mono uppercase text-slate-900 placeholder:normal-case placeholder:font-sans focus:border-[#0F2C59] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2C59] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E4B8F] disabled:opacity-60 transition"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Consultar
          </button>
        </form>

        {error && (
          <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {ticket && (
          <div className="space-y-6">
            {/* Progreso del estado */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="font-mono text-lg font-bold text-[#0F2C59]">
                    {ticket.codigo}
                  </span>
                  <h2 className="mt-0.5 text-base font-bold text-slate-900">
                    {ticket.asunto}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={ticket.prioridad} />
                  <StatusBadge status={ticket.estado} />
                </div>
              </div>

              {/* Stepper visual */}
              <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {TICKET_STATUSES.map((st, idx) => {
                  const done = idx <= currentStepIndex;
                  const isCurrent = idx === currentStepIndex;
                  return (
                    <div
                      key={st}
                      className={`rounded-xl border p-2 text-center text-[11px] font-semibold transition ${
                        isCurrent
                          ? "border-[#0F2C59] bg-[#0F2C59] text-white shadow-sm"
                          : done
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-slate-50 text-slate-400"
                      }`}
                    >
                      {st}
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2.5 text-slate-600">
                  <Building2 className="h-4 w-4 shrink-0 mt-0.5 text-[#0F2C59]" />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Dependencia / Oficina
                    </p>
                    <p className="text-slate-900">{ticket.dependencia}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 text-slate-600">
                  <UserCheck className="h-4 w-4 shrink-0 mt-0.5 text-[#0F2C59]" />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Especialista Asignado
                    </p>
                    <p className="text-slate-900">
                      {ticket.tecnico_nombre || "Pendiente por asignar"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 text-slate-600">
                  <Wrench className="h-4 w-4 shrink-0 mt-0.5 text-[#0F2C59]" />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Categoría y Solicitante
                    </p>
                    <p className="text-slate-900">
                      {ticket.categoria} — {ticket.solicitante_nombre}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 text-slate-600">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5 text-[#0F2C59]" />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Fecha de Registro
                    </p>
                    <p className="text-slate-900">
                      {formatDateVE(ticket.created_at)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
                <p className="text-xs font-semibold uppercase text-slate-500 mb-1">
                  Descripción reportada
                </p>
                <p className="whitespace-pre-wrap">{ticket.descripcion}</p>
              </div>

              {ticket.adjunto_url && (
                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase text-slate-500 mb-2">
                    Imagen adjunta
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ticket.adjunto_url}
                    alt="Adjunto del ticket"
                    className="max-h-72 rounded-xl border border-slate-200 object-contain"
                  />
                </div>
              )}

              {ticket.solucion_tecnica && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <div className="flex items-center gap-2 font-bold mb-1">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    Solución Técnica Aplicada
                  </div>
                  <p className="whitespace-pre-wrap">
                    {ticket.solucion_tecnica}
                  </p>
                </div>
              )}
            </div>

            {/* Bitácora pública */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-4">
                Bitácora de Seguimiento
              </h3>
              {logs.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Aún no hay actualizaciones registradas.
                </p>
              ) : (
                <div className="space-y-4">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="relative border-l-2 border-blue-200 pl-4 pb-1"
                    >
                      <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-[#0F2C59]" />
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-slate-900">
                          {log.accion}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="font-medium text-slate-700">
                          {log.autor_nombre}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500">
                          {formatDateVE(log.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-700">
                        {log.detalle}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function ConsultarPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <Loader2 className="h-8 w-8 animate-spin text-[#0F2C59]" />
        </div>
      }
    >
      <ConsultarContent />
    </Suspense>
  );
}
