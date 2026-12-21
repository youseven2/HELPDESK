"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import { formatDateVE } from "@/lib/constants";

interface NotificationItem {
  id: number;
  ticket_id: number | null;
  codigo: string;
  titulo: string;
  mensaje: string;
  tipo: string;
  leida: number;
  created_at: string;
}

export function NotificationBell({ darkBg = false }: { darkBg?: boolean }) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.notifications || []);
      setUnread(data.unreadCount || 0);
    } catch {
      // Silenciar error de red transitorio
    }
  }, []);

  useEffect(() => {
    const t0 = setTimeout(() => {
      loadNotifications();
    }, 0);
    const interval = setInterval(loadNotifications, 20000);
    return () => {
      clearTimeout(t0);
      clearInterval(interval);
    };
  }, [loadNotifications]);

  const markAsRead = async (id: number) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, leida: 1 } : n))
    );
    setUnread((u) => Math.max(0, u - 1));
    setOpen(false);
  };

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, leida: 1 })));
    setUnread(0);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`relative rounded-xl p-2 transition ${
          darkBg
            ? "text-white hover:bg-white/10"
            : "text-slate-600 hover:bg-slate-100"
        }`}
        aria-label="Notificaciones"
        title="Notificaciones del sistema"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden text-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-slate-50">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Notificaciones ({unread} sin leer)
            </span>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F2C59] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Marcar todas
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">
                No tiene notificaciones recientes.
              </p>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  className={`p-3.5 text-xs transition ${
                    n.leida ? "bg-white" : "bg-blue-50/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-slate-900">{n.titulo}</p>
                    {!n.leida && (
                      <span className="h-2 w-2 rounded-full bg-[#0F2C59] shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="mt-1 text-slate-600 leading-relaxed">
                    {n.mensaje}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{formatDateVE(n.created_at)}</span>
                    {n.ticket_id && (
                      <Link
                        href={`/panel/tickets/${n.ticket_id}`}
                        onClick={() => markAsRead(n.id)}
                        className="inline-flex items-center gap-1 font-semibold text-[#0F2C59] hover:underline"
                      >
                        Ver caso
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
