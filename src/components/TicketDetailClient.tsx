"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Save,
  Send,
  Lock,
  Globe,
  UserPlus,
  Building2,
  Phone,
  Clock,
  MessageCircle,
} from "lucide-react";
import { PriorityBadge, StatusBadge } from "./TicketBadges";
import { useToast } from "./ToastProvider";
import type { SessionPayload } from "@/lib/auth";
import { buildAnalystAssignedWhatsAppUrl } from "@/lib/whatsapp";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  formatDateVE,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/constants";

interface TicketDetail {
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
  tecnico_id: number | null;
  tecnico_nombre: string | null;
  tecnico_telefono?: string | null;
  solucion_tecnica: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

interface LogEntry {
  id: number;
  autor_nombre: string;
  autor_rol: string;
  accion: string;
  detalle: string;
  es_interno: number | boolean;
  created_at: string;
}

interface TechUser {
  id: number;
  nombre: string;
  role: string;
  telefono?: string;
  especialidades: string[];
}

export function TicketDetailClient({
  ticketId,
  session,
}: {
  ticketId: string;
  session: SessionPayload;
}) {
  const { showToast } = useToast();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [techs, setTechs] = useState<TechUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [estado, setEstado] = useState<TicketStatus>("Abierto");
  const [prioridad, setPrioridad] = useState<TicketPriority>("Media");
  const [tecnicoId, setTecnicoId] = useState<string>("");
  const [solucion, setSolucion] = useState("");
  const [saving, setSaving] = useState(false);

  const [comentario, setComentario] = useState("");
  const [esInterno, setEsInterno] = useState(false);
  const [sendingComment, setSendingComment] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ticketRes, usersRes] = await Promise.all([
        fetch(`/api/tickets/${ticketId}`),
        fetch("/api/users"),
      ]);
      const tData = await ticketRes.json();
      const uData = await usersRes.json();

      if (ticketRes.ok && tData.ticket) {
        setTicket(tData.ticket);
        setLogs(tData.logs || []);
        setEstado(tData.ticket.estado);
        setPrioridad(tData.ticket.prioridad);
        setTecnicoId(
          tData.ticket.tecnico_id ? String(tData.ticket.tecnico_id) : ""
        );
        setSolucion(tData.ticket.solucion_tecnica || "");
      }
      if (usersRes.ok && uData.users) {
        setTechs(
          uData.users.filter(
            (u: TechUser) => u.role === "TECNICO" || u.role === "ADMIN"
          )
        );
      }
    } catch {
      showToast("error", "Error", "No se pudo cargar el detalle del ticket.");
    } finally {
      setLoading(false);
    }
  }, [ticketId, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado,
          prioridad,
          tecnico_id: tecnicoId ? Number(tecnicoId) : null,
          solucion_tecnica: solucion,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", "Error", data.error || "No se pudo guardar.");
        return;
      }
      setTicket(data.ticket);
      setLogs(data.logs || []);
      showToast(
        "success",
        "Ticket actualizado",
        "Se guardaron los cambios en la bitácora."
      );
    } catch {
      showToast("error", "Error", "Error de conexión.");
    } finally {
      setSaving(false);
    }
  };

  const handleSelfAssign = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tecnico_id: session.userId }),
      });
      const data = await res.json();
      if (res.ok) {
        setTicket(data.ticket);
        setLogs(data.logs || []);
        setTecnicoId(String(session.userId));
        setEstado(data.ticket.estado);
        showToast("success", "Caso asignado", "El ticket ahora está a tu cargo.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comentario.trim()) return;
    setSendingComment(true);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          comentario: comentario.trim(),
          es_interno: esInterno,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", "Error", data.error || "No se pudo agregar nota.");
        return;
      }
      setLogs(data.logs || []);
      setComentario("");
      showToast(
        "success",
        esInterno ? "Nota interna agregada" : "Comentario publicado"
      );
    } catch {
      showToast("error", "Error", "No se pudo enviar el comentario.");
    } finally {
      setSendingComment(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#0F2C59]" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        Ticket no encontrado.{" "}
        <Link href="/panel/tickets" className="font-bold underline">
          Volver al listado
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/panel/tickets"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F2C59]"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a la cola de tickets
        </Link>
        {ticket.tecnico_id !== session.userId && (
          <button
            type="button"
            onClick={handleSelfAssign}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-[#0F2C59] hover:bg-blue-100"
          >
            <UserPlus className="h-4 w-4" />
            Tomar este caso
          </button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Columna izquierda: Detalles + Bitácora */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-base font-bold text-[#0F2C59]">
                  {ticket.codigo}
                </span>
                <h1 className="mt-1 text-xl font-bold text-slate-900">
                  {ticket.asunto}
                </h1>
              </div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={ticket.prioridad} />
                <StatusBadge status={ticket.estado} />
              </div>
            </div>

            <div className="grid gap-3 text-xs sm:grid-cols-3 text-slate-600">
              <div className="flex items-start gap-2">
                <Building2 className="h-4 w-4 shrink-0 text-[#0F2C59]" />
                <div>
                  <p className="font-semibold text-slate-500">Dependencia</p>
                  <p className="text-slate-900">{ticket.dependencia}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="h-4 w-4 shrink-0 text-[#0F2C59]" />
                <div>
                  <p className="font-semibold text-slate-500">
                    Solicitante / Contacto
                  </p>
                  <p className="text-slate-900">
                    {ticket.solicitante_nombre} ({ticket.contacto})
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="h-4 w-4 shrink-0 text-[#0F2C59]" />
                <div>
                  <p className="font-semibold text-slate-500">Registrado</p>
                  <p className="text-slate-900">
                    {formatDateVE(ticket.created_at)}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-800">
              <p className="mb-1 text-[11px] font-bold uppercase text-slate-500">
                Descripción del Problema ({ticket.categoria})
              </p>
              <p className="whitespace-pre-wrap">{ticket.descripcion}</p>
            </div>

            {ticket.adjunto_url && (
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase text-slate-500">
                  Evidencia / Captura Adjunta
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ticket.adjunto_url}
                  alt="Adjunto"
                  className="max-h-80 rounded-xl border border-slate-200 object-contain"
                />
              </div>
            )}
          </div>

          {/* Bitácora y Comentarios */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
            <h2 className="text-base font-bold text-slate-900">
              Historial / Bitácora de Seguimiento
            </h2>

            <div className="space-y-4">
              {logs.map((log) => {
                const isInternal = Boolean(log.es_interno);
                return (
                  <div
                    key={log.id}
                    className={`rounded-xl border p-3.5 text-sm ${
                      isInternal
                        ? "border-amber-200 bg-amber-50/70"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {log.accion}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="font-medium text-slate-700">
                          {log.autor_nombre} ({log.autor_rol})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {isInternal ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/70 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                            <Lock className="h-3 w-3" /> Nota Interna
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                            <Globe className="h-3 w-3" /> Público
                          </span>
                        )}
                        <span className="text-slate-500">
                          {formatDateVE(log.created_at)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-slate-800">
                      {log.detalle}
                    </p>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleAddComment}
              className="border-t border-slate-100 pt-4 space-y-3"
            >
              <label className="block text-xs font-semibold uppercase text-slate-700">
                Agregar Seguimiento / Nota
              </label>
              <textarea
                rows={3}
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                placeholder="Escriba un diagnóstico, avance o mensaje para el solicitante..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={esInterno}
                    onChange={(e) => setEsInterno(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#0F2C59]"
                  />
                  <span>
                    Marcar como <strong>Nota Interna</strong> (solo visible para
                    técnicos/admin)
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={sendingComment || !comentario.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2C59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E4B8F] disabled:opacity-50"
                >
                  {sendingComment ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Registrar en Bitácora
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Columna derecha: Gestión de estado, asignación y solución */}
        <div className="space-y-6">
          <form
            onSubmit={handleSaveChanges}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Gestión del Caso
            </h2>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Estado del Ticket
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as TicketStatus)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
              >
                {TICKET_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Prioridad
              </label>
              <select
                value={prioridad}
                onChange={(e) => setPrioridad(e.target.value as TicketPriority)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
              >
                {TICKET_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Especialista Asignado
              </label>
              {session.role === "ADMIN" ? (
                <select
                  value={tecnicoId}
                  onChange={(e) => setTecnicoId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
                >
                  <option value="">-- Sin asignar --</option>
                  {techs.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre}{" "}
                      {t.especialidades?.length
                        ? `(${t.especialidades.join(", ")})`
                        : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  {ticket.tecnico_nombre || "Sin asignar"}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Solución Técnica (Visible al solicitante)
              </label>
              <textarea
                rows={4}
                value={solucion}
                onChange={(e) => setSolucion(e.target.value)}
                placeholder="Detalle las acciones técnicas realizadas para resolver la incidencia..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F2C59] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1E4B8F] disabled:opacity-60 transition"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Guardar Cambios
            </button>

            {(() => {
              const selectedTech = techs.find(
                (t) => String(t.id) === tecnicoId
              );
              const targetName =
                selectedTech?.nombre || ticket.tecnico_nombre;
              const targetPhone =
                selectedTech?.telefono || ticket.tecnico_telefono;
              if (!tecnicoId && !ticket.tecnico_id) return null;
              return (
                <a
                  href={buildAnalystAssignedWhatsAppUrl(
                    ticket,
                    targetPhone,
                    targetName,
                    typeof window !== "undefined" ? window.location.origin : ""
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
                >
                  <MessageCircle className="h-4 w-4" />
                  Notificar Analista por WhatsApp
                </a>
              );
            })()}
          </form>
        </div>
      </div>
    </div>
  );
}
