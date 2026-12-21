"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Ticket,
  PlusCircle,
  Search,
  Users,
  UserCircle,
  LogIn,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Headset,
  Home,
} from "lucide-react";
import type { SessionPayload } from "@/lib/auth";
import { useToast } from "./ToastProvider";
import { NotificationBell } from "./NotificationBell";

interface AppShellProps {
  children: React.ReactNode;
  user: SessionPayload | null;
}

export function AppShell({ children, user }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [collapsed, setCollapsed] = useState(false);

  const isStaff = user?.role === "ADMIN" || user?.role === "TECNICO";

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    showToast("info", "Sesión cerrada", "Ha salido del sistema correctamente.");
    router.push("/");
    router.refresh();
  };

  const navItems = [
    { href: "/", label: "Inicio", icon: Home, show: true },
    { href: "/nuevo-ticket", label: "Nuevo Ticket", icon: PlusCircle, show: true },
    { href: "/consultar", label: "Consultar Caso", icon: Search, show: true },
    {
      href: "/panel",
      label: "Dashboard",
      icon: LayoutDashboard,
      show: isStaff,
    },
    {
      href: "/panel/tickets",
      label: "Tickets",
      icon: Ticket,
      show: isStaff,
    },
    {
      href: "/panel/usuarios",
      label: "Técnicos y Usuarios",
      icon: Users,
      show: user?.role === "ADMIN",
    },
    {
      href: "/panel/perfil",
      label: "Mi Perfil",
      icon: UserCircle,
      show: Boolean(user),
    },
  ].filter((item) => item.show);

  const mobileNavItems = isStaff
    ? [
        { href: "/panel", label: "Panel", icon: LayoutDashboard },
        { href: "/panel/tickets", label: "Tickets", icon: Ticket },
        { href: "/nuevo-ticket", label: "Crear", icon: PlusCircle },
        { href: "/consultar", label: "Consultar", icon: Search },
        user.role === "ADMIN"
          ? { href: "/panel/usuarios", label: "Usuarios", icon: Users }
          : { href: "/panel/perfil", label: "Perfil", icon: UserCircle },
      ]
    : [
        { href: "/", label: "Inicio", icon: Home },
        { href: "/nuevo-ticket", label: "Nuevo Ticket", icon: PlusCircle },
        { href: "/consultar", label: "Consultar", icon: Search },
        { href: "/login", label: "Ingresar", icon: LogIn },
      ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/panel") return pathname === "/panel";
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      {/* Sidebar Desktop (Colapsable) */}
      <aside
        className={`no-print hidden md:flex md:flex-col md:shrink-0 bg-[#0F2C59] text-white transition-all duration-200 ${
          collapsed ? "md:w-20" : "md:w-64"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
          <Link href="/" className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-amber-400">
              <Headset className="h-6 w-6" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight">
                  MPPC Helpdesk
                </p>
                <p className="truncate text-[11px] text-blue-200">
                  Mesa de Ayuda OTIC
                </p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-blue-200 hover:bg-white/10 hover:text-white"
            title={collapsed ? "Expandir menú" : "Colapsar menú"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-white text-[#0F2C59] shadow-sm"
                    : "text-blue-100 hover:bg-white/10 hover:text-white"
                } ${collapsed ? "justify-center" : ""}`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          {user ? (
            <div className="space-y-2">
              {!collapsed && (
                <div className="rounded-xl bg-white/10 px-3 py-2">
                  <p className="truncate text-xs font-semibold text-white">
                    {user.nombre}
                  </p>
                  <p className="truncate text-[11px] text-amber-300">
                    {user.role === "ADMIN"
                      ? "Administrador"
                      : user.role === "TECNICO"
                        ? "Técnico de Soporte"
                        : "Solicitante"}
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-blue-100 hover:bg-red-500/20 hover:text-white transition ${
                  collapsed ? "justify-center" : ""
                }`}
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {!collapsed && <span>Cerrar Sesión</span>}
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className={`flex w-full items-center gap-2 rounded-xl bg-amber-500 px-3 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition ${
                collapsed ? "justify-center" : ""
              }`}
            >
              <LogIn className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Acceso Personal OTIC</span>}
            </Link>
          )}
        </div>
      </aside>

      {/* Contenedor Principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header Móvil */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-[#0F2C59] px-3 py-2.5 text-white md:hidden">
          <Link href="/" className="flex items-center gap-2 min-w-0">
            <div className="rounded-lg bg-white px-2 py-1 shadow-sm shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-mppc.png"
                alt="Ministerio del Poder Popular para la Cultura"
                className="h-6 w-auto object-contain"
              />
            </div>
            <span className="truncate text-xs font-bold text-amber-300">
              Helpdesk
            </span>
          </Link>
          {user ? (
            <div className="flex items-center gap-1.5 shrink-0">
              {isStaff && <NotificationBell darkBg />}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                Salir
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-400 transition"
            >
              <LogIn className="h-3.5 w-3.5" />
              Acceso OTIC
            </Link>
          )}
        </header>

        {/* Cintillo Institucional Superior (Desktop) */}
        <div className="no-print hidden md:flex items-center justify-between border-b border-slate-200 bg-white px-6 py-2.5">
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <Link href="/" className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-mppc.png"
                alt="Ministerio del Poder Popular para la Cultura"
                className="h-9 w-auto object-contain"
              />
            </Link>
            <span className="h-5 w-px bg-slate-200" />
            <span className="font-medium text-slate-700">
              Sistema de Gestión de Soporte Técnico — OTIC
            </span>
          </div>
          {user ? (
            <div className="flex items-center gap-3 text-xs">
              {isStaff && <NotificationBell />}
              <span className="text-slate-500">
                Conectado como{" "}
                <strong className="text-slate-800">{user.nombre}</strong>
              </span>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-[#0F2C59] border border-blue-200">
                {user.role}
              </span>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-400 transition"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              <span>Acceso Personal OTIC</span>
            </Link>
          )}
        </div>

        {/* Contenido */}
        <main className="flex-1 p-4 pb-24 md:p-6 md:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Barra de Navegación Inferior en Celulares */}
      <nav className="no-print fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 backdrop-blur px-1 py-1.5 md:hidden shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium transition min-w-[60px] ${
                active
                  ? "text-[#0F2C59] font-semibold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <div
                className={`rounded-full p-1 ${
                  active ? "bg-blue-50 text-[#0F2C59]" : ""
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <span className="truncate max-w-[70px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
