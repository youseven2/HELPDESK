"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  UserPlus,
  Edit3,
  KeyRound,
  Power,
  Loader2,
  X,
  Check,
} from "lucide-react";
import { useToast } from "./ToastProvider";
import { TECH_SPECIALTIES, type UserRole } from "@/lib/constants";

interface UserItem {
  id: number;
  username: string;
  email: string;
  nombre: string;
  role: UserRole;
  especialidades: string[];
  dependencia: string;
  telefono: string;
  activo: boolean;
  created_at: string;
}

export function UsersClient({ currentUserId }: { currentUserId: number }) {
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);

  const [nombre, setNombre] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("TECNICO");
  const [telefono, setTelefono] = useState("");
  const [dependencia, setDependencia] = useState(
    "Oficina de Tecnología de la Información y Comunicación (OTIC)"
  );
  const [especialidades, setEspecialidades] = useState<string[]>([]);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState<UserItem | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      if (res.ok) setUsers(data.users || []);
    } catch {
      showToast("error", "Error", "No se pudo cargar la lista de usuarios.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadUsers();
    }, 0);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const openCreate = () => {
    setEditingUser(null);
    setNombre("");
    setUsername("");
    setEmail("");
    setRole("TECNICO");
    setTelefono("");
    setDependencia(
      "Oficina de Tecnología de la Información y Comunicación (OTIC)"
    );
    setEspecialidades(["Hardware"]);
    setPassword("");
    setModalOpen(true);
  };

  const openEdit = (u: UserItem) => {
    setEditingUser(u);
    setNombre(u.nombre);
    setUsername(u.username);
    setEmail(u.email);
    setRole(u.role);
    setTelefono(u.telefono || "");
    setDependencia(u.dependencia || "");
    setEspecialidades(u.especialidades || []);
    setPassword("");
    setModalOpen(true);
  };

  const toggleSpecialty = (spec: string) => {
    setEspecialidades((prev) =>
      prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec]
    );
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) {
        const res = await fetch(`/api/users/${editingUser.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre,
            email,
            role,
            telefono,
            dependencia,
            especialidades,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast("error", "Error", data.error || "No se pudo actualizar.");
          return;
        }
        showToast("success", "Usuario actualizado", nombre);
      } else {
        const res = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nombre,
            username,
            email,
            role,
            telefono,
            dependencia,
            especialidades,
            password,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast("error", "Error", data.error || "No se pudo crear.");
          return;
        }
        showToast("success", "Usuario creado", `${nombre} (${role})`);
      }
      setModalOpen(false);
      loadUsers();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: UserItem) => {
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activo: !u.activo }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("error", "Error", data.error || "Operación no permitida.");
      return;
    }
    showToast(
      "info",
      u.activo ? "Usuario desactivado" : "Usuario activado",
      u.nombre
    );
    loadUsers();
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetPassword.length < 6) {
      showToast(
        "error",
        "Contraseña inválida",
        "Debe tener al menos 6 caracteres."
      );
      return;
    }
    const res = await fetch(`/api/users/${resetTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPassword: resetPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("error", "Error", data.error || "No se pudo restablecer.");
      return;
    }
    showToast(
      "success",
      "Contraseña restablecida",
      `Se actualizó la clave de ${resetTarget.nombre}.`
    );
    setResetTarget(null);
    setResetPassword("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Gestión de Técnicos y Usuarios
          </h1>
          <p className="text-sm text-slate-600">
            Administre especialistas de soporte, áreas de especialidad, accesos
            y contraseñas.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2C59] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1E4B8F] shadow-sm transition"
        >
          <UserPlus className="h-4 w-4" />
          Nuevo Técnico / Usuario
        </button>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#0F2C59]" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {users.map((u) => (
            <div
              key={u.id}
              className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                u.activo
                  ? "border-slate-200"
                  : "border-slate-200 bg-slate-50/70 opacity-75"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      {u.nombre}
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        u.role === "ADMIN"
                          ? "bg-purple-100 text-purple-800"
                          : u.role === "TECNICO"
                            ? "bg-blue-100 text-[#0F2C59]"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {u.role === "TECNICO" ? "TÉCNICO" : u.role}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        u.activo
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {u.activo ? "Activo" : "Desactivado"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    @{u.username} • {u.email}
                  </p>
                  {u.telefono && (
                    <p className="text-xs text-slate-500">Tel: {u.telefono}</p>
                  )}
                </div>
              </div>

              {u.especialidades?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {u.especialidades.map((sp) => (
                    <span
                      key={sp}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                    >
                      {sp}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(u)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetTarget(u);
                    setResetPassword("");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Restablecer Clave
                </button>
                {u.id !== currentUserId && (
                  <button
                    type="button"
                    onClick={() => handleToggleActive(u)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                      u.activo
                        ? "border-red-200 text-red-700 hover:bg-red-50"
                        : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {u.activo ? "Desactivar" : "Activar"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear / Editar Usuario */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {editingUser ? "Editar Usuario" : "Registrar Nuevo Usuario"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nombre y Apellido *
                </label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Usuario *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingUser)}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ej: l.gonzalez"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Correo Institucional *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="usuario@mincultura.gob.ve"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Rol en el Sistema *
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="TECNICO">
                      Técnico / Especialista de Soporte
                    </option>
                    <option value="ADMIN">Administrador</option>
                    <option value="SOLICITANTE">Solicitante</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Teléfono / Extensión
                  </label>
                  <input
                    type="text"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    placeholder="Ext. 1020"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {!editingUser && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Contraseña Inicial * (mín. 6 caracteres)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Áreas de Especialidad
                </label>
                <div className="flex flex-wrap gap-2">
                  {TECH_SPECIALTIES.map((spec) => {
                    const active = especialidades.includes(spec);
                    return (
                      <button
                        key={spec}
                        type="button"
                        onClick={() => toggleSpecialty(spec)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? "border-[#0F2C59] bg-[#0F2C59] text-white"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {spec}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2C59] px-5 py-2 text-xs font-bold text-white hover:bg-[#1E4B8F] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {editingUser ? "Guardar Cambios" : "Crear Usuario"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Restablecer Contraseña */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-base font-bold text-slate-900">
              Restablecer Contraseña
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Usuario: <strong>{resetTarget.nombre}</strong>
            </p>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nueva Contraseña (mín. 6 caracteres)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0F2C59] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E4B8F]"
                >
                  Actualizar Clave
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
