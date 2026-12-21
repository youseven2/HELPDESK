import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/constants";
import { getDb } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TECNICO")) {
    return NextResponse.json({ error: "Acceso no autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const ticket = db
    .prepare(
      `
      SELECT t.*, u.nombre AS tecnico_nombre, u.telefono AS tecnico_telefono
      FROM tickets t
      LEFT JOIN users u ON u.id = t.tecnico_id
      WHERE t.id = ?
      LIMIT 1
    `
    )
    .get(Number(id));

  if (!ticket) {
    return NextResponse.json(
      { error: "Ticket no encontrado." },
      { status: 404 }
    );
  }

  const logs = db
    .prepare(
      `
      SELECT * FROM ticket_logs
      WHERE ticket_id = ?
      ORDER BY created_at ASC
    `
    )
    .all(Number(id));

  return NextResponse.json({ ticket, logs });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "TECNICO")) {
    return NextResponse.json({ error: "Acceso no autorizado." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const ticketId = Number(id);
    const db = getDb();

    const current = db
      .prepare("SELECT * FROM tickets WHERE id = ? LIMIT 1")
      .get(ticketId) as Record<string, unknown> | undefined;

    if (!current) {
      return NextResponse.json(
        { error: "Ticket no encontrado." },
        { status: 404 }
      );
    }

    const body = await req.json();
    const now = new Date().toISOString();

    let nextStatus = String(current.estado) as TicketStatus;
    let nextPriority = String(current.prioridad) as TicketPriority;
    let nextTechId: number | null =
      current.tecnico_id !== null ? Number(current.tecnico_id) : null;
    let nextSolucion = String(current.solucion_tecnica || "");
    let resolvedAt = current.resolved_at ? String(current.resolved_at) : null;

    const logEntries: Array<{
      accion: string;
      detalle: string;
      es_interno: number;
    }> = [];

    if (body.estado !== undefined) {
      const requestedStatus = String(body.estado) as TicketStatus;
      if (!TICKET_STATUSES.includes(requestedStatus)) {
        return NextResponse.json({ error: "Estado inválido." }, { status: 400 });
      }
      if (requestedStatus !== current.estado) {
        nextStatus = requestedStatus;
        if (
          (requestedStatus === "Resuelto" || requestedStatus === "Cerrado") &&
          !resolvedAt
        ) {
          resolvedAt = now;
        } else if (
          requestedStatus !== "Resuelto" &&
          requestedStatus !== "Cerrado"
        ) {
          resolvedAt = null;
        }
        logEntries.push({
          accion: "Cambio de estado",
          detalle: `Estado actualizado de "${current.estado}" a "${requestedStatus}".`,
          es_interno: 0,
        });
      }
    }

    if (body.prioridad !== undefined) {
      const requestedPriority = String(body.prioridad) as TicketPriority;
      if (!TICKET_PRIORITIES.includes(requestedPriority)) {
        return NextResponse.json(
          { error: "Prioridad inválida." },
          { status: 400 }
        );
      }
      if (requestedPriority !== current.prioridad) {
        nextPriority = requestedPriority;
        logEntries.push({
          accion: "Cambio de prioridad",
          detalle: `Prioridad cambiada de "${current.prioridad}" a "${requestedPriority}".`,
          es_interno: 1,
        });
      }
    }

    if (body.tecnico_id !== undefined) {
      const requestedTech =
        body.tecnico_id === null || body.tecnico_id === ""
          ? null
          : Number(body.tecnico_id);

      // Técnicos solo pueden auto-asignarse casos sin asignar o asignados a sí mismos; Admin puede asignar a cualquiera
      if (
        session.role === "TECNICO" &&
        requestedTech !== session.userId &&
        requestedTech !== nextTechId
      ) {
        return NextResponse.json(
          {
            error:
              "Solo el Administrador puede asignar o reasignar casos a otros técnicos.",
          },
          { status: 403 }
        );
      }

      if (requestedTech !== nextTechId) {
        nextTechId = requestedTech;
        if (requestedTech) {
          const techRow = db
            .prepare("SELECT nombre FROM users WHERE id = ?")
            .get(requestedTech) as { nombre: string } | undefined;
          if (!techRow) {
            return NextResponse.json(
              { error: "Técnico seleccionado no existe." },
              { status: 400 }
            );
          }
          if (nextStatus === "Abierto") {
            nextStatus = "Asignado";
          }
          logEntries.push({
            accion: "Asignación",
            detalle: `Ticket asignado al especialista ${techRow.nombre}.`,
            es_interno: 0,
          });
          // Notificación en la aplicación para el analista asignado
          db.prepare(
            `
            INSERT INTO notifications (user_id, ticket_id, codigo, titulo, mensaje, tipo, leida, created_at)
            VALUES (?, ?, ?, ?, ?, 'TICKET_ASIGNADO', 0, ?)
          `
          ).run(
            requestedTech,
            ticketId,
            String(current.codigo),
            `Caso Asignado: ${current.codigo}`,
            `Se te asignó el ticket "${current.asunto}" de ${current.dependencia}.`,
            now
          );
        } else {
          logEntries.push({
            accion: "Asignación",
            detalle: "Se removió la asignación del técnico.",
            es_interno: 1,
          });
        }
      }
    }

    if (body.solucion_tecnica !== undefined) {
      const sol = String(body.solucion_tecnica).trim();
      if (sol !== nextSolucion) {
        nextSolucion = sol;
        if (sol) {
          logEntries.push({
            accion: "Solución registrada",
            detalle: sol,
            es_interno: 0,
          });
        }
      }
    }

    if (body.comentario !== undefined) {
      const comment = String(body.comentario).trim();
      if (comment) {
        const esInterno = body.es_interno ? 1 : 0;
        logEntries.push({
          accion: esInterno ? "Nota interna" : "Comentario",
          detalle: comment,
          es_interno: esInterno,
        });
      }
    }

    db.prepare(
      `
      UPDATE tickets
      SET estado = ?, prioridad = ?, tecnico_id = ?, solucion_tecnica = ?,
          updated_at = ?, resolved_at = ?
      WHERE id = ?
    `
    ).run(
      nextStatus,
      nextPriority,
      nextTechId,
      nextSolucion,
      now,
      resolvedAt,
      ticketId
    );

    const insertLog = db.prepare(`
      INSERT INTO ticket_logs (ticket_id, user_id, autor_nombre, autor_rol, accion, detalle, es_interno, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const entry of logEntries) {
      insertLog.run(
        ticketId,
        session.userId,
        session.nombre,
        session.role,
        entry.accion,
        entry.detalle,
        entry.es_interno,
        now
      );
    }

    const updatedTicket = db
      .prepare(
        `
        SELECT t.*, u.nombre AS tecnico_nombre, u.telefono AS tecnico_telefono
        FROM tickets t
        LEFT JOIN users u ON u.id = t.tecnico_id
        WHERE t.id = ?
      `
      )
      .get(ticketId);

    const logs = db
      .prepare(
        `SELECT * FROM ticket_logs WHERE ticket_id = ? ORDER BY created_at ASC`
      )
      .all(ticketId);

    return NextResponse.json({ ticket: updatedTicket, logs });
  } catch (err) {
    console.error("Update ticket error:", err);
    return NextResponse.json(
      { error: "No se pudo actualizar el ticket." },
      { status: 500 }
    );
  }
}
