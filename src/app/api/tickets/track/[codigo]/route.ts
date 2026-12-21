import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ codigo: string }> }
) {
  const { codigo } = await context.params;
  const cleanCode = decodeURIComponent(codigo).trim().toUpperCase();

  if (!cleanCode) {
    return NextResponse.json(
      { error: "Debe indicar un código de ticket." },
      { status: 400 }
    );
  }

  const db = getDb();
  const ticket = db
    .prepare(
      `
      SELECT t.id, t.codigo, t.solicitante_nombre, t.dependencia, t.contacto,
             t.categoria, t.prioridad, t.asunto, t.descripcion, t.adjunto_url,
             t.estado, t.solucion_tecnica, t.created_at, t.updated_at, t.resolved_at,
             u.nombre AS tecnico_nombre
      FROM tickets t
      LEFT JOIN users u ON u.id = t.tecnico_id
      WHERE upper(t.codigo) = ?
      LIMIT 1
    `
    )
    .get(cleanCode);

  if (!ticket) {
    return NextResponse.json(
      { error: `No se encontró ningún ticket con el código ${cleanCode}.` },
      { status: 404 }
    );
  }

  const logs = db
    .prepare(
      `
      SELECT id, autor_nombre, autor_rol, accion, detalle, created_at
      FROM ticket_logs
      WHERE ticket_id = ? AND es_interno = 0
      ORDER BY created_at ASC
    `
    )
    .all(Number(ticket.id));

  return NextResponse.json({ ticket, logs });
}
