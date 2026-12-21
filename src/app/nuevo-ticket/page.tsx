"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  Copy,
  FileImage,
  Loader2,
  Send,
  Search,
  X,
  MessageCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import type { SessionPayload } from "@/lib/auth";
import { buildTicketCreatedWhatsAppUrl } from "@/lib/whatsapp";
import {
  MPPC_DEPENDENCIAS,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
} from "@/lib/constants";

export default function NuevoTicketPage() {
  const { showToast } = useToast();
  const [user, setUser] = useState<SessionPayload | null>(null);

  const [solicitante, setSolicitante] = useState("");
  const [dependencia, setDependencia] = useState("");
  const [contacto, setContacto] = useState("");
  const [categoria, setCategoria] = useState<string>("Hardware/PC");
  const [prioridad, setPrioridad] = useState<string>("Media");
  const [asunto, setAsunto] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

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
          setSolicitante((prev) => prev || data.user.nombre);
          if (data.user.dependencia) {
            setDependencia((prev) => prev || data.user.dependencia);
          }
          if (data.user.telefono) {
            setContacto((prev) => prev || data.user.telefono);
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (selected.size > 8 * 1024 * 1024) {
      showToast(
        "error",
        "Archivo muy pesado",
        "La imagen no puede superar los 8 MB."
      );
      return;
    }
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const clearFile = () => {
    setFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !solicitante.trim() ||
      !dependencia.trim() ||
      !contacto.trim() ||
      !asunto.trim() ||
      !descripcion.trim()
    ) {
      showToast(
        "error",
        "Campos incompletos",
        "Por favor complete todos los campos obligatorios."
      );
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("solicitante_nombre", solicitante.trim());
      fd.append("dependencia", dependencia.trim());
      fd.append("contacto", contacto.trim());
      fd.append("categoria", categoria);
      fd.append("prioridad", prioridad);
      fd.append("asunto", asunto.trim());
      fd.append("descripcion", descripcion.trim());
      if (file) {
        fd.append("adjunto", file);
      }

      const res = await fetch("/api/tickets", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(
          "error",
          "Error al crear ticket",
          data.error || "Intente nuevamente."
        );
        return;
      }

      setCreatedCode(data.ticket.codigo);
      showToast(
        "success",
        "Ticket registrado exitosamente",
        `Código asignado: ${data.ticket.codigo}`
      );
    } catch {
      showToast(
        "error",
        "Error de conexión",
        "No se pudo conectar con el servidor."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copyCode = () => {
    if (!createdCode) return;
    navigator.clipboard.writeText(createdCode);
    showToast("info", "Código copiado", createdCode);
  };

  const resetForm = () => {
    setCreatedCode(null);
    setAsunto("");
    setDescripcion("");
    clearFile();
  };

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Nuevo Ticket de Soporte Técnico
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Complete el formulario para reportar una falla o requerimiento ante
            la Oficina de Tecnología de la Información y Comunicación (OTIC).
          </p>
        </div>

        {createdCode ? (
          <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-10 space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-900">
                ¡Solicitud Registrada Correctamente!
              </h2>
              <p className="text-sm text-slate-600">
                Se envió un aviso automático al equipo de soporte técnico en la
                aplicación. Guarde su código correlativo para consultar el
                estado en cualquier momento:
              </p>
            </div>

            <div className="mx-auto inline-flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3">
              <span className="font-mono text-2xl font-bold tracking-wider text-[#0F2C59]">
                {createdCode}
              </span>
              <button
                type="button"
                onClick={copyCode}
                className="rounded-lg bg-white p-2 text-[#0F2C59] shadow-sm hover:bg-slate-100"
                title="Copiar código"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row sm:flex-wrap">
              <a
                href={buildTicketCreatedWhatsAppUrl(
                  {
                    codigo: createdCode,
                    solicitante_nombre: solicitante,
                    dependencia,
                    categoria,
                    prioridad,
                    asunto,
                    contacto,
                  },
                  typeof window !== "undefined" ? window.location.origin : ""
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 shadow-sm transition"
              >
                <MessageCircle className="h-4 w-4" />
                Enviar Aviso por WhatsApp
              </a>
              <Link
                href={`/consultar?codigo=${encodeURIComponent(createdCode)}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2C59] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E4B8F]"
              >
                <Search className="h-4 w-4" />
                Ver Estado del Ticket
              </Link>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Registrar Otro Ticket
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Nombre y Apellido del Solicitante *
                </label>
                <input
                  type="text"
                  required
                  value={solicitante}
                  onChange={(e) => setSolicitante(e.target.value)}
                  placeholder="Ej: María Fernanda Pérez"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Teléfono / Extensión o Correo *
                </label>
                <input
                  type="text"
                  required
                  value={contacto}
                  onChange={(e) => setContacto(e.target.value)}
                  placeholder="Ej: Ext. 2040 / usuario@mincultura.gob.ve"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Dependencia / Dirección / Oficina o Ente Adscrito *
              </label>
              <input
                type="text"
                required
                list="mppc-dependencias"
                value={dependencia}
                onChange={(e) => setDependencia(e.target.value)}
                placeholder="Seleccione o escriba su oficina o ente adscrito"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
              />
              <datalist id="mppc-dependencias">
                {MPPC_DEPENDENCIAS.map((dep) => (
                  <option key={dep} value={dep} />
                ))}
              </datalist>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Categoría del Incidente *
                </label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
                >
                  {TICKET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Nivel de Prioridad *
                </label>
                <select
                  value={prioridad}
                  onChange={(e) => setPrioridad(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
                >
                  {TICKET_PRIORITIES.map((prio) => (
                    <option key={prio} value={prio}>
                      {prio}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Asunto del Problema *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={asunto}
                onChange={(e) => setAsunto(e.target.value)}
                placeholder="Resumen breve de la incidencia (ej: Sin acceso a red en equipo de recepción)"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Descripción Detallada *
              </label>
              <textarea
                required
                rows={4}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Describa qué ocurre, mensajes de error en pantalla, número de bien nacional del equipo si aplica, etc."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Adjuntar foto / captura */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Adjuntar Foto o Captura de Pantalla (Opcional)
              </label>
              {previewUrl ? (
                <div className="relative inline-block rounded-xl border border-slate-200 bg-slate-50 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Vista previa de adjunto"
                    className="max-h-56 rounded-lg object-contain"
                  />
                  <button
                    type="button"
                    onClick={clearFile}
                    className="absolute -top-2 -right-2 rounded-full bg-red-600 p-1.5 text-white shadow hover:bg-red-700"
                    title="Quitar imagen"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center hover:border-[#0F2C59] hover:bg-blue-50/40 transition">
                  <div className="flex items-center gap-2 text-[#0F2C59]">
                    <Camera className="h-6 w-6" />
                    <FileImage className="h-6 w-6" />
                  </div>
                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-[#0F2C59]">
                      Toque para tomar foto o seleccionar imagen
                    </span>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      PNG, JPG, WEBP o GIF (máx. 8 MB)
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#0F2C59] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#1E4B8F] disabled:opacity-60 transition"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {submitting ? "Registrando..." : "Enviar Solicitud de Soporte"}
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}
