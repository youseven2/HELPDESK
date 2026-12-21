"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, LogIn, ArrowLeft } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      showToast(
        "error",
        "Datos requeridos",
        "Ingrese su usuario/correo y contraseña."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(
          "error",
          "Error de acceso",
          data.error || "Credenciales inválidas."
        );
        return;
      }

      showToast(
        "success",
        `Bienvenido, ${data.user.nombre}`,
        "Sesión iniciada correctamente."
      );
      if (data.user.role === "ADMIN" || data.user.role === "TECNICO") {
        router.push("/panel");
      } else {
        router.push("/nuevo-ticket");
      }
      router.refresh();
    } catch {
      showToast("error", "Error", "No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50/40 to-slate-100 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <div className="mx-auto inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-mppc.png"
              alt="Ministerio del Poder Popular para la Cultura"
              className="h-12 w-auto object-contain"
            />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Mesa de Ayuda OTIC — MPPC
          </h1>
          <p className="text-xs text-slate-600">
            Ministerio del Poder Popular para la Cultura de Venezuela
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-base font-bold text-slate-900">
            Iniciar Sesión
          </h2>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Usuario o Correo Institucional
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin o admin@mincultura.gob.ve"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Contraseña
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#0F2C59] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F2C59] px-4 py-3 text-sm font-bold text-white hover:bg-[#1E4B8F] disabled:opacity-60 transition"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            {loading ? "Verificando..." : "Ingresar al Sistema"}
          </button>

          <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-3 text-xs text-slate-600 space-y-1">
            <p className="font-semibold text-[#0F2C59]">
              Credenciales iniciales (Seed):
            </p>
            <p>
              Administrador: <code className="font-mono font-bold">admin</code>{" "}
              / <code className="font-mono font-bold">123456</code>
            </p>
            <p>
              Técnico ejemplo:{" "}
              <code className="font-mono font-bold">c.mendoza</code> /{" "}
              <code className="font-mono font-bold">123456</code>
            </p>
          </div>
        </form>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F2C59]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al Portal de Atención
          </Link>
        </div>
      </div>
    </div>
  );
}
