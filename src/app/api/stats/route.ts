import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { TICKET_CATEGORIES, TICKET_STATUSES } from "@/lib/constants";
import { getDb } from "@/lib/db";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TECNICO")) {
    return NextResponse.json({ error: "Acceso no autorizado." }, { status: 401 });
  }

  const db = getDb();
  const tickets = db
    .prepare(
      `
      SELECT t.*, u.nombre AS tecnico_nombre
      FROM tickets t
      LEFT JOIN users u ON u.id = t.tecnico_id
    `
    )
    .all() as Array<Record<string, unknown>>;

  const total = tickets.length;
  const abiertos = tickets.filter((t) => t.estado === "Abierto").length;
  const enProceso = tickets.filter(
    (t) =>
      t.estado === "Asignado" ||
      t.estado === "En Proceso" ||
      t.estado === "En Espera"
  ).length;
  const resueltos = tickets.filter(
    (t) => t.estado === "Resuelto" || t.estado === "Cerrado"
  ).length;

  // Tiempo promedio de resolución en horas
  const resolvedDurations: number[] = [];
  for (const t of tickets) {
    if (t.resolved_at && t.created_at) {
      const start = new Date(String(t.created_at)).getTime();
      const end = new Date(String(t.resolved_at)).getTime();
      if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
        resolvedDurations.push((end - start) / 3600000);
      }
    }
  }
  const avgResolutionHours =
    resolvedDurations.length > 0
      ? Number(
          (
            resolvedDurations.reduce((acc, v) => acc + v, 0) /
            resolvedDurations.length
          ).toFixed(1)
        )
      : 0;

  // Distribución por estado
  const byStatus = TICKET_STATUSES.map((status) => ({
    name: status,
    value: tickets.filter((t) => t.estado === status).length,
  }));

  // Distribución por categoría
  const byCategory = TICKET_CATEGORIES.map((cat) => ({
    name: cat,
    value: tickets.filter((t) => t.categoria === cat).length,
  })).sort((a, b) => b.value - a.value);

  // Rendimiento por técnico
  const techs = db
    .prepare(
      "SELECT id, nombre FROM users WHERE role = 'TECNICO' ORDER BY nombre ASC"
    )
    .all() as Array<{ id: number; nombre: string }>;

  const byTechnician = techs.map((tech) => {
    const assigned = tickets.filter(
      (t) => Number(t.tecnico_id) === Number(tech.id)
    );
    const resolved = assigned.filter(
      (t) => t.estado === "Resuelto" || t.estado === "Cerrado"
    );
    return {
      name: tech.nombre,
      asignados: assigned.length,
      resueltos: resolved.length,
    };
  });

  // Volumen por semana (últimas 4 semanas)
  const now = Date.now();
  const weekLabels = ["Hace 3 sem.", "Hace 2 sem.", "Sem. pasada", "Esta semana"];
  const byWeek = weekLabels.map((label, idx) => {
    const weeksBack = 3 - idx;
    const minTs = now - (weeksBack + 1) * 7 * 86400000;
    const maxTs = now - weeksBack * 7 * 86400000;
    const count = tickets.filter((t) => {
      const ts = new Date(String(t.created_at)).getTime();
      return ts >= minTs && ts <= maxTs;
    }).length;
    return { name: label, tickets: count };
  });

  const dependencias = Array.from(
    new Set(tickets.map((t) => String(t.dependencia)).filter(Boolean))
  ).sort();

  return NextResponse.json({
    kpis: {
      total,
      abiertos,
      enProceso,
      resueltos,
      avgResolutionHours,
    },
    charts: {
      byStatus,
      byCategory,
      byTechnician,
      byWeek,
    },
    dependencias,
  });
}
