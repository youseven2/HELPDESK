"use client";

import React, { useState } from "react";
import { KeyRound, Loader2, Shield } from "lucide-react";
import { useToast } from "./ToastProvider";
import type { SessionPayload } from "@/lib/auth";

export function ProfileClient({ session }: { session: SessionPayload }) {
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast(
        "error",
        "Contraseña corta",
        "La nueva contraseña debe tener al menos 6 caracteres."
      );
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", "Error", data.error || "No se pudo actualizar.");
        return;
      }
      showToast(
        "success",
        "Contraseña actualizada",
        "Sus credenciales han sido actualizadas."
      );
      setCurrentPassword("");
      setNewPassword("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mi Perfil</h1>
        <p className="text-sm text-slate-600">
          Información de su cuenta institucional y seguridad
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#0F2C59]">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {session.nombre}
            </h2>
            <p className="text-xs text-slate-500">
              @{session.username} • {session.email} • Rol: {session.role}
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleUpdate}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 text-base font-bold text-slate-900">
          <KeyRound className="h-5 w-5 text-[#0F2C59]" />
          Cambiar Contraseña
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Contraseña Actual
          </label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Nueva Contraseña (mín. 6 caracteres)
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F2C59] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E4B8F] disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Actualizar Contraseña
        </button>
      </form>
    </div>
  );
}
